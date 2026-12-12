const dialogReturnPathKey = "dialogReturnPath";

export function openDialogUrl(dialogPath: string, parentPath: string): void {
  const { pathname, search, hash } = window.location;
  if (pathname === dialogPath) return;

  window.history.pushState(
    pathname === parentPath ? { [dialogReturnPathKey]: parentPath } : null,
    "",
    `${dialogPath}${search}${hash}`
  );
}

export function closeDialogUrl(dialogPath: string, parentPath: string): void {
  const { pathname, search, hash } = window.location;
  if (pathname !== dialogPath) return;

  if (window.history.state?.[dialogReturnPathKey] === parentPath) {
    window.history.back();
    return;
  }

  window.history.replaceState(null, "", `${parentPath}${search}${hash}`);
}
