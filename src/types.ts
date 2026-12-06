export type FeedbackType = 'unclear' | 'not_applicable' | 'better_way';

export type FeedbackStatus = 'pending' | 'accepted' | 'rejected';

export interface TemplateVariable {
  key: string;
  label: string;
}

export interface ScriptTemplate {
  id: string;
  name: string;
  scene: string;
  body: string;
  variables: TemplateVariable[];
  values: Record<string, string>;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  category: string;
  url: string;
  updatedAt: string;
}

export interface StepFeedback {
  id: string;
  stepId: string;
  type: FeedbackType;
  content: string;
  status: FeedbackStatus;
  createdAt: string;
  author: string;
}

export interface SopStep {
  id: string;
  code: string;
  title: string;
  index: number;
  total: number;
  ownerRole: string;
  template: ScriptTemplate;
  docs: KnowledgeDoc[];
}
