export interface OAuthStateRecord {
  state: string;
  userId: string;
  codeVerifier: string;
  codeChallenge: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface OAuthStateStore {
  save(record: OAuthStateRecord): Promise<void>;
  consume(state: string, now: Date): Promise<OAuthStateRecord | undefined>;
}

export interface SwiggyTokenRecord {
  userId: string;
  accessToken: string;
  tokenType: "Bearer";
  scope: string;
  issuedAt: Date;
  expiresAt: Date;
}

export interface SwiggyTokenStore {
  save(record: SwiggyTokenRecord): Promise<void>;
  get(userId: string): Promise<SwiggyTokenRecord | undefined>;
  delete(userId: string): Promise<boolean>;
}
