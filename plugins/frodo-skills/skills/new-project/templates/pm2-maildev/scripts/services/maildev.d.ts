// MailDev ships no types; this is the little of its API scripts/services/maildev.ts uses.
declare module "maildev" {
  import type { EventEmitter } from "node:events";

  export interface MailDevOptions {
    web?: number;
    smtp?: number;
    ip?: string;
    webIp?: string;
  }

  export class MailDev {
    constructor(options?: MailDevOptions);
    start(): Promise<{ smtp: EventEmitter }>;
    stop(): Promise<void>;
  }
}
