// Transparent viewport layer. One draw for the entire frame, including the letterbox.
// The PNG contains premultiplied colour after upload. On pencil glyphs red is path progress.
const VS = `#version 300 es
in vec4 vertex;
in vec4 tint;
in float progress;
uniform vec2 viewport;
uniform vec2 atlasSize;
out vec2 uv;
out vec4 color;
out float reveal;
void main(){
  gl_Position = vec4(vertex.xy / viewport * vec2(2.,-2.) + vec2(-1.,1.), 0., 1.);
  uv = vertex.zw / atlasSize;
  color = tint;
  reveal = progress;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 color;
in float reveal;
uniform sampler2D atlas;
out vec4 pixel;
void main(){
  vec4 g = texture(atlas, uv, -0.35);
  if (reveal >= 0.) {
    float position = g.r / max(g.a, 0.001);
    g = vec4(g.a * smoothstep(position - .025, position, reveal));
  }
  pixel = g * vec4(color.rgb * color.a, color.a);
}`;

export class Glyphs {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", { antialias: false, depth: false, premultipliedAlpha: true });
    this.data = new Float32Array(512 * 6 * 9);
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => this.setup());
  }
  async load() {
    this.image = new Image();
    this.image.src = "assets/type/film.png";
    [this.faces] = await Promise.all([fetch("assets/type/film.json").then(r => r.json()), this.image.decode()]);
    this.setup();
  }
  setup() {
    const gl = this.gl, program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader); gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const [name, size, offset] of [["vertex", 4, 0], ["tint", 4, 4], ["progress", 1, 8]]) {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 36, offset * 4);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform2f(gl.getUniformLocation(program, "atlasSize"), this.image.width, this.image.height);
    this.viewport = gl.getUniformLocation(program, "viewport");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  measure(s, face, size, gap = 0) {
    const { glyphs } = this.faces[face];
    let width = 0;
    for (const c of s) width += glyphs[c][0] * size + gap;
    return width ? width - gap : 0;
  }
  // Coordinates are relative to the film frame. Clip where labels leave a moving panel.
  line(s, x, y, { face = "ui", size, color = "#efe6d6", alpha = 1, align = "left", gap = 0,
    base, draw, clip, maxWidth } = {}) {
    if (!s || alpha <= 0 || draw <= 0) return;
    const { glyphs, em } = this.faces[face];
    let width = this.measure(s, face, size, gap);
    if (width > maxWidth) { size *= maxWidth / width; gap *= maxWidth / width; width = maxWidth; }
    const k = size / em, rgb = parseInt(color.slice(1), 16);
    const r = (rgb >> 16) / 255, g = ((rgb >> 8) & 255) / 255, b = (rgb & 255) / 255;
    x -= align === "center" ? width / 2 : align === "right" ? width : 0;
    if (base !== "alphabetic") y += size * 0.38;
    for (const c of s) {
      const [advance, u, v, w, h, dx, dy] = glyphs[c];
      if (w) {
        const l = x + dx * k, top = y + dy * k;
        const x0 = clip ? Math.max(l, clip[0]) : l, x1 = clip ? Math.min(l + w*k, clip[2]) : l + w*k;
        const y0 = clip ? Math.max(top, clip[1]) : top, y1 = clip ? Math.min(top + h*k, clip[3]) : top + h*k;
        if (x1 > x0 && y1 > y0) {
          if (this.n + 54 > this.data.length) {
            const next = new Float32Array(this.data.length * 2);
            next.set(this.data); this.data = next;
          }
          const data = this.data;
          for (let j = 0; j < 6; j++) {
            const px = j === 0 || j === 2 || j === 3 ? x0 : x1, py = j < 2 || j === 4 ? y0 : y1;
            data[this.n++] = px + this.frame.left; data[this.n++] = py + this.frame.top;
            data[this.n++] = u + (px - l) / k; data[this.n++] = v + (py - top) / k;
            data[this.n++] = r; data[this.n++] = g; data[this.n++] = b;
            data[this.n++] = alpha; data[this.n++] = draw ?? -1;
          }
        }
      }
      x += advance * size + gap;
    }
  }
  begin(frame) { this.frame = frame; this.n = 0; }
  flush() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.viewport, innerWidth, innerHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.n) return;
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, this.n / 9);
  }
}
