import { useEffect, useState } from "react";
import { schedulesApi } from "../api/schedulesApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import {
  buildSessionSlots,
  normalizeTimeToHHmm,
  parseTimeToMinutes,
} from "../utils/scheduleSlots";

const DEFAULT_CONFIG = {
  startTimeMorning: "07:00",
  endTimeMorning: "11:30",
  startTimeAfternoon: "13:00",
  endTimeAfternoon: "17:30",
  duration: "45",
  numScheduleToBreak: "3",
  breakDuration: "15",
};

export function useScheduleConfig() {
  const [form, setForm] = useState(DEFAULT_CONFIG);
  const [morningSlots, setMorningSlots] = useState([]);
  const [afternoonSlots, setAfternoonSlots] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    const controller = new AbortController();

    schedulesApi
      .getConfig({ signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        const cfg = res?.data;
        if (!cfg) return;

        const nextForm = {
          startTimeMorning: cfg.startTimeMorning
            ? normalizeTimeToHHmm(cfg.startTimeMorning)
            : DEFAULT_CONFIG.startTimeMorning,
          endTimeMorning: cfg.endTimeMorning
            ? normalizeTimeToHHmm(cfg.endTimeMorning)
            : DEFAULT_CONFIG.endTimeMorning,
          startTimeAfternoon: cfg.startTimeAfternoon
            ? normalizeTimeToHHmm(cfg.startTimeAfternoon)
            : DEFAULT_CONFIG.startTimeAfternoon,
          endTimeAfternoon: cfg.endTimeAfternoon
            ? normalizeTimeToHHmm(cfg.endTimeAfternoon)
            : DEFAULT_CONFIG.endTimeAfternoon,
          duration:
            cfg.duration != null
              ? String(cfg.duration)
              : DEFAULT_CONFIG.duration,
          numScheduleToBreak:
            cfg.numScheduleToBreak != null
              ? String(cfg.numScheduleToBreak)
              : DEFAULT_CONFIG.numScheduleToBreak,
          breakDuration:
            cfg.breakDuration != null
              ? String(cfg.breakDuration)
              : DEFAULT_CONFIG.breakDuration,
        };

        const periodMinutes = Number(nextForm.duration);
        const every = Number(nextForm.numScheduleToBreak || 0);
        const breakMinutes = Number(nextForm.breakDuration || 0);

        setForm(nextForm);
        setMorningSlots(
          buildSessionSlots({
            label: "Sáng",
            startStr: nextForm.startTimeMorning,
            endStr: nextForm.endTimeMorning,
            periodMinutes,
            numScheduleToBreak: every,
            breakMinutes,
          }),
        );
        setAfternoonSlots(
          buildSessionSlots({
            label: "Chiều",
            startStr: nextForm.startTimeAfternoon,
            endStr: nextForm.endTimeAfternoon,
            periodMinutes,
            numScheduleToBreak: every,
            breakMinutes,
          }),
        );
      })
      .catch((err) => {
        if (err?.name === "AbortError" || controller.signal.aborted) return;
        setErrorMsg(err?.message || "Không thể tải cấu hình lịch học!");
      });

    return () => controller.abort();
  }, []);

  const setField = (field) => (value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const periodMinutes = Number(form.duration);
    const every = Number(form.numScheduleToBreak || 0);
    const breakMinutes = Number(form.breakDuration || 0);

    if (!Number.isInteger(periodMinutes) || periodMinutes <= 0) {
      setErrorMsg("Thời gian 1 tiết phải là số nguyên lớn hơn 0!");
      return;
    }

    if (
      !Number.isInteger(every) ||
      every < 0 ||
      !Number.isInteger(breakMinutes) ||
      breakMinutes < 0
    ) {
      setErrorMsg("Khoảng cách và thời lượng giải lao phải là số nguyên >= 0!");
      return;
    }

    const mStart = parseTimeToMinutes(form.startTimeMorning);
    const mEnd = parseTimeToMinutes(form.endTimeMorning);
    const aStart = parseTimeToMinutes(form.startTimeAfternoon);
    const aEnd = parseTimeToMinutes(form.endTimeAfternoon);

    if (mStart === null || mEnd === null || aStart === null || aEnd === null) {
      setErrorMsg("Vui lòng nhập giờ hợp lệ theo định dạng HH:mm (vd: 07:00)!");
      return;
    }

    if (mEnd <= mStart || aEnd <= aStart) {
      setErrorMsg("Giờ kết thúc phải lớn hơn giờ bắt đầu ở cả hai buổi!");
      return;
    }

    const normalizedMorningStart = normalizeTimeToHHmm(form.startTimeMorning);
    const normalizedMorningEnd = normalizeTimeToHHmm(form.endTimeMorning);
    const normalizedAfternoonStart = normalizeTimeToHHmm(
      form.startTimeAfternoon,
    );
    const normalizedAfternoonEnd = normalizeTimeToHHmm(form.endTimeAfternoon);

    const computedMorning = buildSessionSlots({
      label: "Sáng",
      startStr: normalizedMorningStart,
      endStr: normalizedMorningEnd,
      periodMinutes,
      numScheduleToBreak: every,
      breakMinutes,
    });
    const computedAfternoon = buildSessionSlots({
      label: "Chiều",
      startStr: normalizedAfternoonStart,
      endStr: normalizedAfternoonEnd,
      periodMinutes,
      numScheduleToBreak: every,
      breakMinutes,
    });

    const payload = {
      startTimeMorning: normalizedMorningStart,
      endTimeMorning: normalizedMorningEnd,
      startTimeAfternoon: normalizedAfternoonStart,
      endTimeAfternoon: normalizedAfternoonEnd,
      duration: periodMinutes,
      numScheduleToBreak: every,
      breakDuration: breakMinutes,
    };

    setSubmitting(true);
    try {
      const res = await schedulesApi.setConfig(payload);
      setMorningSlots(computedMorning);
      setAfternoonSlots(computedAfternoon);
      setSuccessMsg(res?.message || "Lưu cấu hình lịch học thành công!");
    } catch (err) {
      setErrorMsg(err?.message || "Không thể lưu cấu hình lịch học!");
    } finally {
      setSubmitting(false);
    }
  };

  return {
    form,
    setField,
    morningSlots,
    afternoonSlots,
    submitting,
    errorMsg,
    successMsg,
    handleSubmit,
  };
}
