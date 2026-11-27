// The mxcli release this bundle is pinned to, and the bundle's own version (YYYY.MM.DD.N).
export const PIN = '0.33.1';
export const BUNDLE = '2026.11.27.1';
// sha256 of each release asset of PIN (GitHub's asset digests, mendixlabs/mxcli v0.33.1). The Studio Pro extension's
// setup downloads mxcli itself and checks it against this table; the file-mode installer does not read it yet.
export const PIN_SHA256 = {
  'mxcli-darwin-amd64': '2287924e48714f55a409c5380cac9f7703dd44e9789e51237985cd4abdb14c32',
  'mxcli-darwin-arm64': 'c967b5ffeb4d7ff5cce5f7dcedf07977e207b065f07a3c99b41944bb8eb75622',
  'mxcli-linux-amd64': 'a3f272fc70d92ee9571b43aa5b62ce2eabe16744e26b2abcef36dbf9810d4aaa',
  'mxcli-linux-arm64': '1cd7d5d49c2c05db31841fa0d8455173ac270a0ff660108b32f337ee04a110a3',
  'mxcli-windows-amd64.exe': '80ae7b6749f41c0f5f265a73c997935e113725f914566c741d1565745ca7a1f4',
  'mxcli-windows-arm64.exe': '4e1d3b4f0f1c8687fe1cc793c654a8b10360ba77b028932c0ec336396e00df2d',
};
