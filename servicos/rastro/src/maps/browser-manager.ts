import path from "node:path";
import fs from "node:fs/promises";
import { chromium, type BrowserContext, type Page } from "playwright";

class BrowserManager {
  private context?: Promise<BrowserContext>;
  private active = 0;
  private waiters: Array<() => void> = [];
  private sessions = new Map<string, Page>();
  readonly profileDir = path.resolve(process.cwd(), ".local", "rastro-profile");

  private async getContext() {
    return this.context ||= (async () => {
      await fs.mkdir(this.profileDir, { recursive: true });
      const context = await chromium.launchPersistentContext(this.profileDir, { headless: process.env.GOOGLE_MAPS_HEADLESS === "1", locale: "pt-BR", viewport: { width: 1440, height: 900 }, args: ["--lang=pt-BR"] });
      // Janela fechada (à mão ou por queda do Chromium): esquece o contexto para a próxima busca abrir outro,
      // em vez de responder erro_interno para sempre.
      context.on("close", () => { this.context = undefined; for (const [id,page] of this.sessions) this.free(id,page); });
      return context;
    })().catch(error => { this.context = undefined; throw error; });
  }
  async page(sessionId: string): Promise<Page> {
    const retained = this.sessions.get(sessionId); if (retained && !retained.isClosed()) { await retained.bringToFront(); return retained; }
    if (this.active >= 2) await new Promise<void>(resolve => this.waiters.push(resolve));
    else this.active++;
    try {
      const context = await this.getContext();
      const used = new Set(this.sessions.values());
      const page = context.pages().find(p => !p.isClosed() && !used.has(p) && p.url()==="about:blank") ?? await context.newPage();
      this.sessions.set(sessionId,page);
      page.once("close",()=>this.free(sessionId,page));
      return page;
    } catch(error) {
      this.next();
      throw error;
    }
  }
  private next() {
    const wake=this.waiters.shift();
    if(wake) wake();
    else this.active=Math.max(0,this.active-1);
  }
  private free(id:string,page:Page) {
    if(this.sessions.get(id)!==page) return;
    this.sessions.delete(id);
    this.next();
  }
  async release(sessionId:string,page:Page,retain=false) {
    if(retain){ await page.bringToFront().catch(()=>undefined); return; }
    await page.close().catch(()=>undefined);
    this.free(sessionId,page);
  }
  async focus(sessionId: string) { const page = this.sessions.get(sessionId); if (page && !page.isClosed()) { await page.bringToFront(); return true; } return false; }
  async close() { if (this.context) await (await this.context).close().catch(() => undefined); this.context = undefined; }
  async executablePath() { return chromium.executablePath(); }
}

const globalState = globalThis as unknown as { rastroMapsBrowser?: BrowserManager };
export const mapsBrowser = globalState.rastroMapsBrowser ||= new BrowserManager();
