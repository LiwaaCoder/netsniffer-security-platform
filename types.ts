export enum AppTab {
  DASHBOARD = 'DASHBOARD',
  CODE = 'CODE',
  SIMULATION = 'SIMULATION',
  THREATS = 'THREATS',
  TOPOLOGY = 'TOPOLOGY',
  ALERTS = 'ALERTS'
}

export interface PacketData {
  id: number;
  timestamp: string;
  srcIp: string;
  dstIp: string;
  srcPort: number;
  dstPort: number;
  protocol: 'TCP' | 'UDP' | 'ICMP' | 'DNS';
  size: number;
  flags: string;
  seqNum: number;
  ackNum: number;
  windowSize: number;
  ttl: number;
}

export interface FilterOptions {
  protocol: string;
  ipFilter: string;
  portFilter: string;
  flagFilter: string;
}
