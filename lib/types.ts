export type UserRole = "creator" | "responder" | "super_admin";
export type FormStatus = "draft" | "published" | "closed" | "archived";
export type QuestionType = "short_answer" | "paragraph" | "multiple_choice" | "checkboxes" | "dropdown";

export type Profile = {
  id: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  provider: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type Form = {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  creator_id: string;
  status: FormStatus;
  theme_text: string | null;
  theme_image_url: string | null;
  allow_one_response_per_user: boolean;
  require_login_to_respond: boolean;
  created_at: string;
  updated_at: string;
};

export type FormSession = {
  id: string;
  form_id: string;
  title: string;
  description: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
};

export type Question = {
  id: string;
  form_id: string;
  session_id: string;
  type: QuestionType;
  text: string;
  description: string | null;
  required: boolean;
  order_index: number;
  validation_rules: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type QuestionOption = {
  id: string;
  question_id: string;
  label: string;
  value: string;
  order_index: number;
  created_at: string;
  updated_at: string;
};

export type ResponseRow = {
  id: string;
  form_id: string;
  user_id: string | null;
  respondent_name: string | null;
  respondent_email: string | null;
  submitted_at: string;
  consent_accepted: boolean;
  consent_accepted_at: string | null;
  ip_address: string | null;
  user_agent: string | null;
};

export type Answer = {
  id: string;
  response_id: string;
  question_id: string;
  value_text: string | null;
  value_json: unknown;
  created_at: string;
};

export type FormWithBuilderData = Form & {
  sessions: Array<FormSession & { questions: Array<Question & { options: QuestionOption[] }> }>;
};
