# Signing in on the phone

Supporting reference for [native-mobile](../SKILL.md). A native app has no runtime sign-in page: the guest
role opens a sign-in page of the app's own, and its button calls Nanoflow Commons' `SignIn`. The guest role
gets this and nothing else. Passed `./mxcli check` and `mx check` with 0 errors (Mendix 11.12.1), after the
pages of the skill's example:

```sql
mdl 1;
create or modify module role Tasks.Anonymous description 'Sees only the phone sign-in screen';
create or modify user role Anonymous ( ModuleRoles: (Tasks.Anonymous, System.User) );
alter app security ( EnableGuestAccess: true, GuestUserRole: Anonymous );

/** What a person types on the phone's sign-in screen. Never stored. */
create or modify non-persistent entity Tasks."LoginAttempt" (
  "UserName": String(100),
  "Password": String(200)
);
grant create, read *, write * on entity Tasks."LoginAttempt" to Tasks.Anonymous;

create or modify nanoflow Tasks."DS_LoginAttempt" ()
returns Tasks."LoginAttempt" as $LoginAttempt
begin
  @caption 'Prepare an empty sign-in form'
  $LoginAttempt = create Tasks."LoginAttempt" ();
  return $LoginAttempt;
end;
grant execute on nanoflow Tasks."DS_LoginAttempt" to Tasks.Anonymous;

create or modify nanoflow Tasks."ACT_SignIn" ($LoginAttempt: Tasks."LoginAttempt")
begin
  @caption 'Check the user name and password'
  $Status = call javascript action NanoflowCommons.SignIn (
    Username = $LoginAttempt/UserName, Password = $LoginAttempt/Password, UseAuthToken = true);
  @caption 'Refused?'
  if $Status != 200 then
    @caption 'Say the sign-in failed'
    show message 'Sign-in failed. Check your user name, password and connection.' type error;
  end if;
end;
grant execute on nanoflow Tasks."ACT_SignIn" to Tasks.Anonymous;

create or modify page Tasks."Login_Phone" (
  Title: 'Sign in',
  Layout: Atlas_Core.NativePhone_TopBarOnly
) {
  dataview LoginPhone_SignInForm (DataSource: nanoflow Tasks."DS_LoginAttempt") {
    textbox LoginPhone_UserNameInput (Label: 'User name', Attribute: UserName)
    textbox LoginPhone_PasswordInput (Label: 'Password', Attribute: Password, Password: true)
    footer {
      actionbutton LoginPhone_SignInButton (Caption: 'Sign in', Icon: glyph 57697, ButtonStyle: Primary,
        Action: call nanoflow Tasks."ACT_SignIn"(LoginAttempt = $currentObject))
    }
  }
};
grant view on page Tasks."Login_Phone" to Tasks.Anonymous;

create or modify navigation NativePhone
  home page Tasks."Task_Overview"
  home page Tasks."Login_Phone" for Anonymous
{
  menu item 'Tasks' ( OnClick: show page Tasks."Task_Overview", Icon: glyph 57430 )
  menu item 'About' ( OnClick: show page Tasks."Task_About", Icon: glyph 57478 )
};
```

On success the app restarts on the signed-in user's home page. The web profile keeps the runtime's own
sign-in page; give the guest role a web home page only when visitors should see one.
