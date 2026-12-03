import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { logger } from '../utils/logger';
import { DEMO_CLIENTS } from './demoStore';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'SEO_MANAGER' | 'SEO_EXECUTIVE' | 'VIEWER';
  isActive: boolean;
  createdAt: string;
}

export type SubscriptionPlan = 'free' | 'starter' | 'agency' | 'enterprise';

export interface StoredOrganization {
  id: string;
  name: string;
  slug: string;
  plan: SubscriptionPlan;
  createdAt: string;
}

export interface StoredMember {
  id: string;
  userId: string;
  organizationId: string;
  role: 'ADMIN' | 'SEO_MANAGER' | 'SEO_EXECUTIVE' | 'VIEWER';
}

export interface StoredIntegration {
  id: string;
  organizationId: string;
  provider: string;
  encryptedData: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  organizations: StoredOrganization[];
  members: StoredMember[];
  clients: any[];
  opportunities: any[];
  backlinks: any[];
  campaigns: any[];
  reports: any[];
  integrations?: StoredIntegration[];
}

export const PLAN_LIMITS: Record<SubscriptionPlan, { maxClients: number; maxBacklinks: number; maxDiscoveryQueries: number; label: string; priceMonthly: number }> = {
  free: { maxClients: 1, maxBacklinks: 10, maxDiscoveryQueries: 25, label: 'Free Tier', priceMonthly: 0 },
  starter: { maxClients: 3, maxBacklinks: 50, maxDiscoveryQueries: 100, label: 'Starter Growth', priceMonthly: 49 },
  agency: { maxClients: 15, maxBacklinks: 250, maxDiscoveryQueries: 500, label: 'Agency Pro', priceMonthly: 149 },
  enterprise: { maxClients: 9999, maxBacklinks: 99999, maxDiscoveryQueries: 99999, label: 'Enterprise Fleet', priceMonthly: 399 },
};

const DB_PATH = path.resolve(process.cwd(), 'data', 'linkplotting.db.json');

class PersistentStore {
  private data: DatabaseSchema = {
    users: [],
    organizations: [],
    members: [],
    clients: [],
    opportunities: [],
    backlinks: [],
    campaigns: [],
    reports: [],
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        this.data = JSON.parse(raw);
        logger.info(`[Database] Loaded persistent multi-tenant store from ${DB_PATH}`);
      } else {
        this.seedInitialData();
        this.save();
        logger.info(`[Database] Initialized new persistent store at ${DB_PATH}`);
      }

      // If clients are empty, seed demo clients for demo agency
      if (!this.data.clients || this.data.clients.length === 0) {
        this.seedDemoClients();
        this.save();
      }
    } catch (err: any) {
      logger.error(`[Database] Failed to load persistent store: ${err.message}. Starting fresh.`);
      this.seedInitialData();
      this.seedDemoClients();
      this.save();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err: any) {
      logger.error(`[Database] Failed to write persistent store: ${err.message}`);
    }
  }

  private seedInitialData() {
    const demoPasswordHash = bcrypt.hashSync('Demo@123456', 10);

    const demoOrg: StoredOrganization = {
      id: 'org-demo-agency-id',
      name: 'Demo Agency',
      slug: 'demo-agency',
      plan: 'agency',
      createdAt: new Date().toISOString(),
    };

    const adminUser: StoredUser = {
      id: 'user-admin-demo-id',
      email: 'admin@linkplotting.demo',
      passwordHash: demoPasswordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    const managerUser: StoredUser = {
      id: 'user-manager-demo-id',
      email: 'manager@linkplotting.demo',
      passwordHash: demoPasswordHash,
      firstName: 'Alex',
      lastName: 'Vance',
      role: 'SEO_MANAGER',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    this.data.organizations = [demoOrg];
    this.data.users = [adminUser, managerUser];
    this.data.members = [
      { id: 'mem-1', userId: adminUser.id, organizationId: demoOrg.id, role: 'ADMIN' },
      { id: 'mem-2', userId: managerUser.id, organizationId: demoOrg.id, role: 'SEO_MANAGER' },
    ];
  }

  private seedDemoClients() {
    const seed = DEMO_CLIENTS.map((c) => ({
      ...c,
      organizationId: 'org-demo-agency-id',
    }));
    this.data.clients = seed;
  }

  // --- Users & Auth ---
  public findUserByEmail(email: string): StoredUser | undefined {
    return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public findUserById(id: string): StoredUser | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public createUser(user: StoredUser): StoredUser {
    this.data.users.push(user);
    this.save();
    return user;
  }

  // --- Organizations & Billing ---
  public findOrgById(id: string): StoredOrganization | undefined {
    return this.data.organizations.find((o) => o.id === id);
  }

  public createOrg(org: StoredOrganization): StoredOrganization {
    this.data.organizations.push(org);
    this.save();
    return org;
  }

  public updateOrgPlan(id: string, plan: SubscriptionPlan): StoredOrganization | undefined {
    const org = this.data.organizations.find((o) => o.id === id);
    if (org) {
      org.plan = plan;
      this.save();
    }
    return org;
  }

  public findUserOrgs(userId: string): StoredOrganization[] {
    const memberOrgs = this.data.members.filter((m) => m.userId === userId).map((m) => m.organizationId);
    return this.data.organizations.filter((o) => memberOrgs.includes(o.id));
  }

  public addMember(member: StoredMember): StoredMember {
    this.data.members.push(member);
    this.save();
    return member;
  }

  public getMember(orgId: string, userId: string): StoredMember | undefined {
    return this.data.members.find((m) => m.organizationId === orgId && m.userId === userId);
  }

  // --- Plan Limits Verification ---
  public checkLimit(orgId: string, resource: 'clients' | 'backlinks'): { allowed: boolean; current: number; max: number; plan: SubscriptionPlan; message?: string } {
    const org = this.findOrgById(orgId) || { plan: 'starter' as SubscriptionPlan };
    const plan = org.plan || 'starter';
    const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.starter;

    if (resource === 'clients') {
      const current = this.getClients(orgId).length;
      const allowed = current < limits.maxClients;
      return {
        allowed,
        current,
        max: limits.maxClients,
        plan,
        message: allowed ? undefined : `Your ${limits.label} is limited to ${limits.maxClients} clients (currently using ${current}). Please upgrade your plan to add more clients.`,
      };
    } else {
      const current = this.getBacklinks(orgId).length;
      const allowed = current < limits.maxBacklinks;
      return {
        allowed,
        current,
        max: limits.maxBacklinks,
        plan,
        message: allowed ? undefined : `Your ${limits.label} is limited to ${limits.maxBacklinks} active backlinks (currently using ${current}). Please upgrade to expand capacity.`,
      };
    }
  }

  // --- Clients (Multi-Tenant Scoped) ---
  public getClients(orgId: string): any[] {
    return this.data.clients.filter((c) => c.organizationId === orgId);
  }

  public getClientById(orgId: string, clientId: string): any {
    return this.data.clients.find((c) => c.id === clientId && c.organizationId === orgId);
  }

  public addClient(client: any): any {
    this.data.clients.unshift(client);
    this.save();
    return client;
  }

  public updateClient(clientId: string, updates: any): any {
    const idx = this.data.clients.findIndex((c) => c.id === clientId);
    if (idx !== -1) {
      this.data.clients[idx] = { ...this.data.clients[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.clients[idx];
    }
    return null;
  }

  public deleteClient(clientId: string): boolean {
    const initialLen = this.data.clients.length;
    this.data.clients = this.data.clients.filter((c) => c.id !== clientId);
    this.data.opportunities = this.data.opportunities.filter((o) => o.clientId !== clientId);
    this.data.backlinks = this.data.backlinks.filter((b) => b.clientId !== clientId);
    this.save();
    return this.data.clients.length < initialLen;
  }

  // --- Opportunities (Multi-Tenant Scoped) ---
  public getOpportunities(orgId: string, clientId?: string): any[] {
    let list = this.data.opportunities;
    if (clientId) {
      list = list.filter((o) => o.clientId === clientId);
    } else {
      const orgClientIds = this.getClients(orgId).map((c) => c.id);
      list = list.filter((o) => orgClientIds.includes(o.clientId) || o.organizationId === orgId);
    }
    return list;
  }

  public addOpportunities(opps: any[]): void {
    this.data.opportunities.unshift(...opps);
    this.save();
  }

  public updateOpportunity(id: string, updates: any): any {
    const idx = this.data.opportunities.findIndex((o) => o.id === id);
    if (idx !== -1) {
      this.data.opportunities[idx] = { ...this.data.opportunities[idx], ...updates };
      this.save();
      return this.data.opportunities[idx];
    }
    return null;
  }

  // --- Backlinks (Multi-Tenant Scoped) ---
  public getBacklinks(orgId: string, clientId?: string): any[] {
    let list = this.data.backlinks;
    if (clientId) {
      list = list.filter((b) => b.clientId === clientId);
    } else {
      const orgClientIds = this.getClients(orgId).map((c) => c.id);
      list = list.filter((b) => orgClientIds.includes(b.clientId) || b.organizationId === orgId);
    }
    return list;
  }

  public addBacklink(backlink: any): any {
    this.data.backlinks.unshift(backlink);
    this.save();
    return backlink;
  }

  public updateBacklink(id: string, updates: any): any {
    const idx = this.data.backlinks.findIndex((b) => b.id === id);
    if (idx !== -1) {
      this.data.backlinks[idx] = { ...this.data.backlinks[idx], ...updates };
      this.save();
      return this.data.backlinks[idx];
    }
    return null;
  }

  public deleteBacklink(id: string): boolean {
    const initialLen = this.data.backlinks.length;
    this.data.backlinks = this.data.backlinks.filter((b) => b.id !== id);
    this.save();
    return this.data.backlinks.length < initialLen;
  }

  // --- Integrations (Multi-Tenant Scoped) ---
  public getIntegrations(orgId: string): StoredIntegration[] {
    if (!this.data.integrations) this.data.integrations = [];
    return this.data.integrations.filter((i) => i.organizationId === orgId);
  }

  public getIntegration(orgId: string, provider: string): StoredIntegration | undefined {
    if (!this.data.integrations) return undefined;
    return this.data.integrations.find(
      (i) => i.organizationId === orgId && i.provider.toLowerCase() === provider.toLowerCase()
    );
  }

  public upsertIntegration(
    orgId: string,
    provider: string,
    encryptedData: string,
    isActive = true
  ): StoredIntegration {
    if (!this.data.integrations) this.data.integrations = [];
    const normProvider = provider.toLowerCase();
    const now = new Date().toISOString();
    const existing = this.data.integrations.find(
      (i) => i.organizationId === orgId && i.provider.toLowerCase() === normProvider
    );
    if (existing) {
      existing.encryptedData = encryptedData;
      existing.isActive = isActive;
      existing.updatedAt = now;
      this.save();
      return existing;
    }
    const created: StoredIntegration = {
      id: `integ-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      organizationId: orgId,
      provider: normProvider,
      encryptedData,
      isActive,
      createdAt: now,
      updatedAt: now,
    };
    this.data.integrations.push(created);
    this.save();
    return created;
  }

  public deleteIntegration(orgId: string, provider: string): void {
    if (!this.data.integrations) return;
    this.data.integrations = this.data.integrations.filter(
      (i) => !(i.organizationId === orgId && i.provider.toLowerCase() === provider.toLowerCase())
    );
    this.save();
  }

  // Raw Access
  public getRawData(): DatabaseSchema {
    return this.data;
  }
}

export const dbStore = new PersistentStore();
