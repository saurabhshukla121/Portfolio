import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import emailjs from "@emailjs/browser";
import {
  FiAlertCircle,
  FiArrowUpRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiGithub,
  FiLinkedin,
  FiMail,
  FiSend,
  FiX,
} from "react-icons/fi";
import { CONTACT_EMAIL, contactLinks, emailJsConfig } from "../config/contact";

const reasons = [
  "Job Offer (Full-time)",
  "Freelance / Contract",
  "Collaboration",
  "Just Networking",
  "Other (specify)",
] as const;

type Reason = (typeof reasons)[number] | "";

type ContactFormValues = {
  name: string;
  email: string;
  reason: Reason;
  custom_reason: string;
  message: string;
};

type ToastState = {
  kind: "success" | "error" | "info";
  message: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(timer);
  }, [onClose, toast]);

  const Icon = toast.kind === "error" ? FiAlertCircle : toast.kind === "success" ? FiCheckCircle : FiCopy;

  return (
    <div
      className={`contact-toast contact-toast--${toast.kind}`}
      role={toast.kind === "error" ? "alert" : "status"}
      aria-live={toast.kind === "error" ? "assertive" : "polite"}
    >
      <Icon aria-hidden="true" />
      <p>{toast.message}</p>
      <button type="button" onClick={onClose} aria-label="Dismiss notification">
        <FiX aria-hidden="true" />
      </button>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="contact-field-error" role="alert">
      <FiAlertCircle aria-hidden="true" />
      {message}
    </p>
  );
}

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  document.execCommand("copy");
  input.remove();
}

export default function ContactExperience() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [istTime, setIstTime] = useState("--:--:--");
  const {
    register,
    control,
    handleSubmit,
    reset,
    resetField,
    formState: { errors, isSubmitting, isValid },
  } = useForm<ContactFormValues>({
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      reason: "",
      custom_reason: "",
      message: "",
    },
  });

  const selectedReason = useWatch({ control, name: "reason" });
  const message = useWatch({ control, name: "message" }) ?? "";
  const isOther = selectedReason === "Other (specify)";

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    const updateTime = () => setIstTime(formatter.format(new Date()));

    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isOther) resetField("custom_reason", { defaultValue: "" });
  }, [isOther, resetField]);

  const showToast = (nextToast: ToastState) => setToast(nextToast);

  const handleCopyEmail = async () => {
    try {
      await copyText(CONTACT_EMAIL);
      showToast({ kind: "info", message: "Email copied to clipboard." });
    } catch {
      showToast({ kind: "error", message: `Copy failed. Email me at ${CONTACT_EMAIL}.` });
    }
  };

  const submitForm = async (values: ContactFormValues) => {
    if (!emailJsConfig.serviceId || !emailJsConfig.templateId || !emailJsConfig.publicKey) {
      console.error("EmailJS public configuration is missing.");
      showToast({
        kind: "error",
        message: `Something went wrong. Please try again or email me directly at ${CONTACT_EMAIL}.`,
      });
      return;
    }

    try {
      const emailReason = values.reason === "Freelance / Contract"
        ? "Freelance or Contract"
        : values.reason;

      await emailjs.send(
        emailJsConfig.serviceId,
        emailJsConfig.templateId,
        {
          name: values.name.trim(),
          email: values.email.trim(),
          reason: emailReason,
          custom_reason: isOther ? values.custom_reason.trim() : "",
          message: values.message.trim(),
          submitted_at: new Date().toISOString(),
          to_email: CONTACT_EMAIL,
        },
        { publicKey: emailJsConfig.publicKey },
      );

      reset();
      showToast({ kind: "success", message: "Message sent — I'll get back to you soon." });
    } catch (error) {
      console.error("Contact form submission failed.", error instanceof Error ? error.message : "Unknown error");
      showToast({
        kind: "error",
        message: `Something went wrong. Please try again or email me directly at ${CONTACT_EMAIL}.`,
      });
    }
  };

  return (
    <div className="contact-experience">
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}

      <header className="contact-header" data-reveal>
        <div>
          <p className="contact-eyebrow"><span aria-hidden="true" /> Open channel</p>
          <h2 className="contact-heading">Let&apos;s build something meaningful.</h2>
        </div>
        <div className="contact-timezone" aria-label="Timezone: India Standard Time, UTC plus 5 hours 30 minutes">
          <FiClock aria-hidden="true" />
          <time className="contact-live-time" aria-live="off">{istTime}</time>
          <span className="contact-timezone-meta">
            <strong>IST</strong>
            <small>UTC+5:30</small>
          </span>
        </div>
      </header>

      <div className="contact-card glass-card" data-reveal>
        <nav className="contact-links contact-action-row" aria-label="Social and contact links">
          <a href={contactLinks.linkedin} target="_blank" rel="noopener noreferrer" aria-label="Open LinkedIn profile">
            <FiLinkedin aria-hidden="true" />
            <span><strong>LinkedIn</strong><small>Professional profile</small></span>
            <FiArrowUpRight aria-hidden="true" />
          </a>
          <a href={contactLinks.github} target="_blank" rel="noopener noreferrer" aria-label="Open GitHub profile">
            <FiGithub aria-hidden="true" />
            <span><strong>GitHub</strong><small>@saurabhshukla121</small></span>
            <FiArrowUpRight aria-hidden="true" />
          </a>
          <button type="button" onClick={handleCopyEmail} aria-label="Copy email address">
            <FiMail aria-hidden="true" />
            <span><strong>Email</strong><small>{CONTACT_EMAIL}</small></span>
            <FiCopy aria-hidden="true" />
          </button>
        </nav>

        <form className="contact-form" onSubmit={handleSubmit(submitForm)} noValidate>
          <div className="contact-form-top">
            <div className="contact-form-intro">
              <div>
                <span>Direct transmission</span>
                <h3>Have something to discuss? Transmit your message and I’ll get back to you soon.</h3>
              </div>
              <FiSend aria-hidden="true" />
            </div>

            <a className="contact-calendly" href={contactLinks.calendly} target="_blank" rel="noopener noreferrer" aria-label="Schedule a call">
              <FiCalendar aria-hidden="true" />
              <span><strong>Schedule a 30 min call</strong><small>Open Calendly</small></span>
              <FiArrowUpRight aria-hidden="true" />
            </a>
          </div>

          <div className="contact-form-layout">
            <div className="contact-details-fields">
              <div className="contact-form-grid">
                <div className="contact-field">
                  <label htmlFor="contact-name">Name <span aria-hidden="true">*</span></label>
                  <input
                    id="contact-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jane Doe"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "contact-name-error" : undefined}
                    {...register("name", {
                      required: "Please enter at least 2 characters.",
                      validate: (value) => value.trim().length >= 2 || "Please enter at least 2 characters.",
                    })}
                  />
                  <FieldError id="contact-name-error" message={errors.name?.message} />
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-email">Email <span aria-hidden="true">*</span></label>
                  <input
                    id="contact-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck="false"
                    placeholder="jane@example.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "contact-email-error" : undefined}
                    {...register("email", {
                      required: "Please enter a valid email address.",
                      validate: (value) => emailPattern.test(value.trim()) || "Please enter a valid email address.",
                    })}
                  />
                  <FieldError id="contact-email-error" message={errors.email?.message} />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-reason">Reason for reaching out <span aria-hidden="true">*</span></label>
                <select
                  id="contact-reason"
                  aria-invalid={Boolean(errors.reason)}
                  aria-describedby={errors.reason ? "contact-reason-error" : undefined}
                  {...register("reason", { required: "Please select a reason for reaching out." })}
                >
                  <option value="">Select a reason</option>
                  {reasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                </select>
                <FieldError id="contact-reason-error" message={errors.reason?.message} />
              </div>

              {isOther && (
                <div className="contact-field contact-custom-field">
                  <label htmlFor="contact-custom-reason">Please specify <span aria-hidden="true">*</span></label>
                  <input
                    id="contact-custom-reason"
                    type="text"
                    autoComplete="off"
                    placeholder="What would you like to discuss?"
                    aria-invalid={Boolean(errors.custom_reason)}
                    aria-describedby={errors.custom_reason ? "contact-custom-reason-error" : undefined}
                    {...register("custom_reason", {
                      required: "Please specify your reason.",
                      validate: (value) => value.trim().length >= 2 || "Please add a little more detail.",
                    })}
                  />
                  <FieldError id="contact-custom-reason-error" message={errors.custom_reason?.message} />
                </div>
              )}
            </div>

            <div className="contact-message-stack">
              <div className="contact-field contact-message-field">
                <div className="contact-field-heading">
                  <label htmlFor="contact-message">Message <span aria-hidden="true">*</span></label>
                  <span className={message.length > 1000 ? "is-over-limit" : ""} aria-live="polite">
                    {message.length}/1000
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  rows={6}
                  autoComplete="off"
                  placeholder="Share the context, scope, or idea…"
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "contact-message-error contact-message-count" : "contact-message-count"}
                  {...register("message", {
                    required: "Please enter at least 10 characters.",
                    validate: {
                      minLength: (value) => value.trim().length >= 10 || "Please enter at least 10 characters.",
                      maxLength: (value) => value.trim().length <= 1000 || "Message must be 1000 characters or fewer.",
                    },
                  })}
                />
                <span id="contact-message-count" className="sr-only">Message length: {message.length} of 1000 characters.</span>
                <FieldError id="contact-message-error" message={errors.message?.message} />
              </div>

              <button className="contact-submit" type="submit" disabled={!isValid || isSubmitting} aria-busy={isSubmitting}>
                <FiSend aria-hidden="true" />
                {isSubmitting ? "SENDING..." : "SEND TRANSMISSION"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
