// The mxcli release this bundle is pinned to, and the bundle's own version (YYYY.MM.DD.N).
export const PIN = '0.34.0';
export const BUNDLE = '2026.11.29.2';
// sha256 of each release asset of PIN (GitHub's asset digests, mendixlabs/mxcli v0.34.0). The Studio Pro extension's
// setup downloads mxcli itself and checks it against this table; the file-mode installer does not read it yet.
export const PIN_SHA256 = {
  'mxcli-darwin-amd64': '8649ed3c972f574c9d5f74a3932041bf2a15769414126740f9bbfd35a94e5a88',
  'mxcli-darwin-arm64': '3744b9d4cdc36427d651232f0fde079310d3542736f532ddd3a1d0e4a61f291c',
  'mxcli-linux-amd64': 'e17cc0dcd2f8ca828e8cc2f548d918d94d96a74e047087a075d9d5ef4ae36199',
  'mxcli-linux-arm64': '94538f971ca122ef58db3495470a483526515767272e84d941bd7dc23c2b5ac5',
  'mxcli-windows-amd64.exe': '6bc8b42fd5f9017bf78833e557d97ba7eb5e50547d9143ee2fe799eae2adfeca',
  'mxcli-windows-arm64.exe': '573ab3d638b02a38e2efcbdccf34cb8842e791531ef6117ba896d69d10441b05',
};
