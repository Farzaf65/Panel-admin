/**
 * Visual Bot Builder & Workflow Engine Type Definitions
 */

export type WorkflowTriggerType = 'command' | 'text_match' | 'callback_data' | 'event';

export type WorkflowNodeType =
  | 'trigger'
  | 'menu'
  | 'message'
  | 'switch_group'
  | 'form'
  | 'condition'
  | 'product_select'
  | 'order_checkout'
  | 'action'
  | 'admin_alert'
  | 'workflow_link'
  | 'end';

export type BotActionType =
  | 'SHOW_MESSAGE'
  | 'SHOW_MENU'
  | 'COLLECT_INPUT'
  | 'VALIDATE_INPUT'
  | 'SAVE_DATA'
  | 'CHECK_CONDITION'
  | 'CALCULATE_AMOUNT'
  | 'SELECT_PRODUCT'
  | 'CREATE_ORDER'
  | 'SHOW_INVOICE'
  | 'GO_TO_STEP'
  | 'GO_BACK'
  | 'SEND_ADMIN_ALERT'
  | 'FORWARD_SUPPORT'
  | 'EXECUTE_SERVICE_ACTION'
  | 'TRANSFER_WORKFLOW';

export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'amount'
  | 'phone'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'boolean'
  | 'date'
  | 'receipt_image'
  | 'transaction_id';

export interface FormFieldOption {
  label: string;
  value: string;
  priceDeltaToman?: number;
}

export interface FormFieldDefinition {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  helperText?: string;
  defaultValue?: any;
  isRequired: boolean;
  options?: FormFieldOption[];
  validationRegex?: string;
  validationErrorMsg?: string;
  minValue?: number;
  maxValue?: number;
  showConditionFieldKey?: string;
  showConditionFieldValue?: any;
}

export interface NodeButton {
  id: string;
  text: string;
  callbackData?: string;
  buttonType: 'inline' | 'reply';
  row: number;
  col: number;
  targetNodeId?: string;
  url?: string;
  actionType?: BotActionType;
  actionPayload?: Record<string, any>;
  badge?: string;
  requiresRole?: string;
  conditionExpression?: string;
}

export interface ConditionRule {
  id: string;
  field: string; // e.g. 'user.isPhoneVerified', 'order.amount', 'form.os'
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'is_empty' | 'is_not_empty';
  value: any;
  targetNodeId?: string;
  label?: string;
}

export interface ActionStep {
  id: string;
  actionType: BotActionType;
  description: string;
  params: Record<string, any>;
  onErrorGotoNodeId?: string;
}

export interface BotNode {
  id: string;
  workflowId: string;
  type: WorkflowNodeType;
  title: string;
  description?: string;
  position: { x: number; y: number };
  
  // Content & Execution Config
  messageText?: string;
  parseMode?: 'markdown' | 'html' | 'plain';
  buttons?: NodeButton[];
  keyboardType?: 'inline' | 'reply' | 'remove';
  
  // Dynamic Form
  formFields?: FormFieldDefinition[];
  formSubmitButtonText?: string;
  
  // Conditional Branching
  conditions?: ConditionRule[];
  defaultNextNodeId?: string;
  
  // Pre-programmed Action Pipeline
  actions?: ActionStep[];
  
  // Product / Checkout Connection
  selectedServiceId?: string;
  selectedPlanId?: string;
  allowLocationSelection?: boolean;
  
  // Workflow Transfer
  targetWorkflowId?: string;
  
  // Metadata & Access Control
  requiredRole?: string;
  isActive: boolean;
  metadata?: Record<string, any>;
}

export interface BotEdge {
  id: string;
  workflowId: string;
  sourceNodeId: string;
  targetNodeId: string;
  label?: string;
  conditionId?: string;
  style?: 'solid' | 'dashed' | 'accent';
}

export interface BotWorkflow {
  id: string;
  title: string;
  description: string;
  category: 'shop' | 'support' | 'auth' | 'custom' | 'system';
  triggerType: WorkflowTriggerType;
  triggerValue: string; // e.g. '/start', 'menu_buy', 'ping_reduce'
  isDefault: boolean;
  isActive: boolean;
  entryNodeId: string;
  nodes: BotNode[];
  edges: BotEdge[];
  version: number;
  isDeployed: boolean;
  deployedAt?: string;
  createdAt: string;
  updatedAt: string;
  author: string;
}

export interface BotWorkflowVersion {
  id: string;
  workflowId: string;
  versionNumber: number;
  changelog: string;
  author: string;
  snapshot: {
    title: string;
    description: string;
    triggerType: WorkflowTriggerType;
    triggerValue: string;
    entryNodeId: string;
    nodes: BotNode[];
    edges: BotEdge[];
  };
  deployedAt: string;
  isLive: boolean;
}

export interface WorkflowValidationIssue {
  type: 'error' | 'warning';
  nodeId?: string;
  message: string;
  fixSuggestion?: string;
}

export interface BotFormSubmission {
  id: string;
  workflowId: string;
  nodeId: string;
  userId: number;
  data: Record<string, any>;
  submittedAt: string;
}

export interface BotExecutionLog {
  id: string;
  workflowId: string;
  nodeId: string;
  userId: number;
  userName?: string;
  eventType: 'trigger' | 'node_enter' | 'action_executed' | 'form_submitted' | 'condition_branched' | 'error';
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
  details: string;
  timestamp: string;
}
