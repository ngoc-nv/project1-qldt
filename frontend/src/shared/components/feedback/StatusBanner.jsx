export function StatusBanner({
  errorMsg,
  successMsg,
  errorClass,
  successClass,
}) {
  return (
    <>
      {errorMsg && <p className={errorClass}>{errorMsg}</p>}
      {successMsg && <p className={successClass}>{successMsg}</p>}
    </>
  );
}
