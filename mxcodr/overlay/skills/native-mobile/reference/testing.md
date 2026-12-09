# Testing a native app

The native-mobile skill states this in short; here in full.

## Testing

No browser opens a native screen, so the browser rule cannot hold for what only the phone shows. Each such
requirement still gets a spec in `tests/` that asserts its content on the server side, with the kit's means
that need no native screen:

- **What is stored**: `oql` after the server call the phone makes. It reads as administrator, so it shows the
  result, never who may see it.
- **A refusal**: sign in on the web profile (`signIn` waits for a home-page marker, so each phone role keeps a web
  home page) and attempt it as that role, `retrieveByIds` for a read. A refused synced change answers 200 and is
  not stored: assert on the data. A 560 "illegally add an object" is a malformed call, not a refusal.
- **Server logic no request reaches**: a microflow test (mxcli's `test-microflows`); a published service: `apiContext`.

Nanoflows run on the device: put a rule the server must enforce in an access rule or a microflow, and test it
there. Web pages of the same app keep the browser tests. In the `requirement -> test` table mark these rows
"server side", and say plainly in your summary that the native screens were not tested in a browser or on a device.
