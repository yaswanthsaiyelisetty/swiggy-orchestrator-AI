import type {
  OAuthStateRecord,
  OAuthStateStore,
  SwiggyTokenRecord,
  SwiggyTokenStore
} from "../../../application/authentication/index.js";
import type { ProtectedToken, TokenCipher } from "../../security/tokenCipher.js";

interface StoredTokenRecord {
  userId: string;
  protectedAccessToken: ProtectedToken;
  tokenType: "Bearer";
  scope: string;
  issuedAt: Date;
  expiresAt: Date;
}

export class InMemoryOAuthStateStore implements OAuthStateStore {
  private readonly records = new Map<string, OAuthStateRecord>();

  public async save(record: OAuthStateRecord): Promise<void> {
    this.records.set(record.state, cloneStateRecord(record));
  }

  public async consume(state: string, now: Date): Promise<OAuthStateRecord | undefined> {
    const record = this.records.get(state);
    this.records.delete(state);

    if (!record || record.expiresAt.getTime() <= now.getTime()) {
      return undefined;
    }

    return cloneStateRecord(record);
  }
}

export class InMemorySwiggyTokenStore implements SwiggyTokenStore {
  private readonly records = new Map<string, StoredTokenRecord>();
  private readonly cipher: TokenCipher;

  public constructor(cipher: TokenCipher) {
    this.cipher = cipher;
  }

  public async save(record: SwiggyTokenRecord): Promise<void> {
    this.records.set(record.userId, {
      userId: record.userId,
      protectedAccessToken: this.cipher.protect(record.accessToken),
      tokenType: record.tokenType,
      scope: record.scope,
      issuedAt: new Date(record.issuedAt),
      expiresAt: new Date(record.expiresAt)
    });
  }

  public async get(userId: string): Promise<SwiggyTokenRecord | undefined> {
    const record = this.records.get(userId);

    if (!record) {
      return undefined;
    }

    return {
      userId: record.userId,
      accessToken: this.cipher.reveal(record.protectedAccessToken),
      tokenType: record.tokenType,
      scope: record.scope,
      issuedAt: new Date(record.issuedAt),
      expiresAt: new Date(record.expiresAt)
    };
  }

  public async delete(userId: string): Promise<boolean> {
    return this.records.delete(userId);
  }

  public tokenEncryptionEnabled(): boolean {
    return this.cipher.encrypted;
  }
}

function cloneStateRecord(record: OAuthStateRecord): OAuthStateRecord {
  return {
    ...record,
    createdAt: new Date(record.createdAt),
    expiresAt: new Date(record.expiresAt)
  };
}
