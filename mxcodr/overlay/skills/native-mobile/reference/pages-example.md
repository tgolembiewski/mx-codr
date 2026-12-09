# Three native pages and the bottom bar, verified

The native-mobile skill points here from "Pages and widgets": a form with native inputs, a gallery list, an
image, and the NativePhone navigation. Copy its shape for your first native pages.

Passed `./mxcli check` and `mx check` with 0 errors (Mendix 11.12.1, Native Mobile Resources 12.3.0):

```sql
mdl 1;
create or modify page Tasks."Task_NewEdit" (
  Params: ( $Task: Tasks."Task" ),
  Title: 'Task',
  Layout: Atlas_Core.NativePhone_Default
) {
  dataview TaskNewEdit_TaskForm (DataSource: $Task) {
    textbox TaskNewEdit_TitleInput (Label: 'Title', Attribute: Title)
    datepicker TaskNewEdit_DueDatePicker (Label: 'Due', Attribute: DueDate)
    nativeswitch TaskNewEdit_DoneSwitch (booleanAttribute: IsDone, showLabel: true, label: 'Done')
    nativeslider TaskNewEdit_PrioritySlider (valueAttribute: Priority, minimumValue: '0', maximumValue: '5', stepSize: '1')
    actionbutton TaskNewEdit_SaveButton (Caption: 'Save', Action: save changes, ButtonStyle: Primary, Icon: glyph 57702)
  }
};
create or modify page Tasks."Task_Overview" (
  Title: 'Tasks',
  Layout: Atlas_Core.NativePhone_Default
) {
  nativegallery TaskOverview_TasksGallery (DataSource: database from Tasks."Task" where IsDone = false,
      phoneColumns: 1, onClick: show page Tasks."Task_NewEdit") {
    template {
      dynamictext TaskOverview_TitleText (Content: '{1}', ContentParams: ({1} = Title))
      nativebadge TaskOverview_TaskBadge (caption: 'Open')
    }
  }
};
create or modify page Tasks."Task_About" (
  Title: 'About',
  Layout: Atlas_Core.NativePhone_Default
) {
  nativeimage TaskAbout_LogoImage (datasource: 'imageUrl', imageUrl: 'https://example.com/logo.png',
    widthUnit: 'points', customWidth: 80, heightUnit: 'points', customHeight: 80)
};
create or modify navigation NativePhone
  home page Tasks."Task_Overview"
{
  menu item 'Tasks' ( OnClick: show page Tasks."Task_Overview", Icon: glyph 57430 )
  menu item 'About' ( OnClick: show page Tasks."Task_About", Icon: glyph 57478 )
};
```
