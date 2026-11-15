// =========================================================================
// CANONICAL CONTACT FORM CONTENT CONFIGURATION (Comms Tower District)
// =========================================================================

export interface ContactFieldConfig {
  label: string;
  placeholder: string;
  maxLength: number;
  required: boolean;
}

export interface ContactFormConfig {
  title: string;
  subtitle: string;
  districtBadge: string;
  fields: {
    name: ContactFieldConfig;
    email: ContactFieldConfig;
    subject: ContactFieldConfig;
    message: ContactFieldConfig;
  };
  honeypotFieldName: string;
  submitButtonText: string;
  submittingText: string;
  sentTitle: string;
  sentMessage: string;
  errorMessages: {
    nameRequired: string;
    emailRequired: string;
    emailInvalid: string;
    emailFakeDomain: string;
    messageRequired: string;
    genericError: string;
  };
}

export const CONTACT_FORM_CONFIG: ContactFormConfig = {
  title: "COMMS TOWER // SECURE DISPATCH",
  subtitle: "Direct Transmission to Surya CN",
  districtBadge: "DIRECT UPLINK",
  fields: {
    name: {
      label: "Operator Name",
      placeholder: "e.g. Alex Mercer",
      maxLength: 64,
      required: true,
    },
    email: {
      label: "Transmission Relay Email",
      placeholder: "e.g. alex@studio.org",
      maxLength: 128,
      required: true,
    },
    subject: {
      label: "Inquiry Channel",
      placeholder: "e.g. Anti-Cheat QA Project Inquiry",
      maxLength: 128,
      required: false,
    },
    message: {
      label: "Encrypted Payload Content",
      placeholder: "Enter dispatch payload / message details...",
      maxLength: 2000,
      required: true,
    },
  },
  honeypotFieldName: "routing_code_hp",
  submitButtonText: "Transmit Dispatch",
  submittingText: "Transmitting...",
  sentTitle: "DISPATCH TRANSMITTED",
  sentMessage: "Your message has been delivered to Surya's dispatch relay.",
  errorMessages: {
    nameRequired: "Operator name is required.",
    emailRequired: "Transmission relay email is required.",
    emailInvalid: "Invalid email format. Please provide a valid address.",
    emailFakeDomain: "Test or placeholder domains are not deliverable.",
    messageRequired: "Payload content is required.",
    genericError: "Transmission failed. Payload preserved; please retry.",
  },
};
