
export interface PidComponent {
  id: string;
  type: 'VALVE' | 'PUMP' | 'TANK' | 'INSTRUMENT' | 'EXCHANGER' | 'PIPE_CONNECTOR' | 'UNKNOWN' | string;
  label: string;
  description?: string;
  position: {
    x: number; // 0 to 100
    y: number; // 0 to 100
  };
}

export interface PidConnection {
  id: string; // Added ID for easier management
  fromId: string;
  toId: string;
  type: 'LIQUID' | 'GAS' | 'SIGNAL' | 'UNKNOWN' | string;
  direction: 'FORWARD' | 'BIDIRECTIONAL' | 'REVERSE';
  label?: string; // For line numbers like "HWL-1-***"
}

export interface DigitizedData {
  components: PidComponent[];
  connections: PidConnection[];
  summary: string;
}

export interface ValidationIssue {
  id: string;
  componentId?: string;
  connectionId?: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  recommendation: string;
}

export interface AppConfig {
  safetyRules: string; // User defined context for the validation agent
}

export interface ProcessingState {
  status: 'IDLE' | 'ANALYZING' | 'VALIDATING' | 'COMPLETE' | 'ERROR';
  message?: string;
}
