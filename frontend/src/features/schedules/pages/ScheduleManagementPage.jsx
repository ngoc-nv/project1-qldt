import { useScheduleConfig } from "../hooks/useScheduleConfig";
import { ScheduleConfigForm } from "../components/ScheduleConfigForm";
import { SchedulePreviewPanel } from "../components/SchedulePreviewPanel";
import styles from "./ScheduleManagementPage.module.css";

export function ScheduleManagementPage() {
  const {
    form,
    setField,
    morningSlots,
    afternoonSlots,
    submitting,
    errorMsg,
    successMsg,
    handleSubmit,
  } = useScheduleConfig();

  return (
    <section className={styles.page}>
      <ScheduleConfigForm
        form={form}
        setField={setField}
        submitting={submitting}
        errorMsg={errorMsg}
        successMsg={successMsg}
        onSubmit={handleSubmit}
      />
      <SchedulePreviewPanel
        morningSlots={morningSlots}
        afternoonSlots={afternoonSlots}
      />
    </section>
  );
}
