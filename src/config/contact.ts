export const CONTACT_EMAIL = "saurabh022000@gmail.com";

export const contactLinks = {
  linkedin: "https://www.linkedin.com/in/saurabh-shukla30/",
  github: "https://github.com/saurabhshukla121",
  calendly: "https://calendly.com/saurabh022000/30min",
} as const;

export const emailJsConfig = {
  serviceId: import.meta.env.PUBLIC_EMAILJS_SERVICE_ID ?? "",
  templateId: import.meta.env.PUBLIC_EMAILJS_TEMPLATE_ID ?? "",
  publicKey: import.meta.env.PUBLIC_EMAILJS_PUBLIC_KEY ?? "",
} as const;

