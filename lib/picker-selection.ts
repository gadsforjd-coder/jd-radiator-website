// Selection state machine for the searchable CountryPicker combobox.
//
// `value`   = what is committed (and would be submitted).
// `restore` = the committed value the user was typing over, kept only so that
//             Escape can cancel the edit.
//
// Rules:
//   • editing the text invalidates the selection at once (value → null), so
//     what is shown and what would be submitted never diverge;
//   • Escape cancels the edit: the selection that was there before typing
//     comes back (audit r3 store follow-up);
//   • leaving the field any other way (blur, click outside) does NOT restore:
//     the invalidation stands and the box snaps to empty;
//   • a real pick, or an external value change, clears the restore point.
export interface PickerSelection<T> {
  value: T | null;
  restore: T | null;
}

export function afterEdit<T>(s: PickerSelection<T>): PickerSelection<T> {
  // Keep the earliest committed value across several keystrokes.
  return { value: null, restore: s.value ?? s.restore };
}

export function afterEscape<T>(s: PickerSelection<T>): PickerSelection<T> {
  return { value: s.value ?? s.restore, restore: null };
}

export function afterLeave<T>(s: PickerSelection<T>): PickerSelection<T> {
  return { value: s.value, restore: null };
}

export function afterSelect<T>(c: T | null): PickerSelection<T> {
  return { value: c, restore: null };
}
