import type { ReceiptDetails, SerializedSessionData } from '~/types';
import puppeteer, { type Browser, type CookieData } from 'puppeteer-core';

import { createSessionProxy } from './core/SessionProxy';
import { parseReceipt } from './receiptParser';
import {
  ShufersalSession,
  type BrowserPage,
  type SessionTransport,
} from './ShufersalSession';
import { ShufersalSessionError } from './ShufersalSessionError';

interface GroceryBotOptions {
  browser?: Browser | (() => Promise<Browser>);
  executablePath?: string;
  browserWSEndpoint?: string;
  headless?: boolean;
  chromiumArgs?: string[];
  takeScreenshotOnErrors?: boolean;
  transport?: SessionTransport;
  fetch?: typeof fetch;
}

export class GroceryBot {
  private browser: Browser | undefined;
  private browserConnecting: Promise<Browser> | undefined;

  constructor(private options: GroceryBotOptions) {}

  async createSession(
    username: string,
    password: string,
    sessionData?: SerializedSessionData,
  ): Promise<ShufersalSession> {
    const session = await this.initSession(username, password);

    try {
      if (sessionData) {
        session.loadCookies(sessionData.cookies as CookieData[]);
        await session.restore();
      } else {
        await session.performLogin();
      }
    } catch (error) {
      if (this.options.takeScreenshotOnErrors && error instanceof Error) {
        const [screenshot, pageContent] = await Promise.allSettled([
          session.takeScreenshot(),
          session.takePageContent(),
        ]);
        throw new ShufersalSessionError(
          error.message,
          error,
          screenshot.status === 'fulfilled' ? screenshot.value : undefined,
          pageContent.status === 'fulfilled' ? pageContent.value : undefined,
        );
      }
      throw error;
    }

    if (this.options.takeScreenshotOnErrors) {
      return createSessionProxy(
        session,
        (error, screenshot, pageContent) =>
          new ShufersalSessionError(
            error.message,
            error,
            screenshot,
            pageContent,
          ),
      );
    }

    return session;
  }

  protected async initSession(
    username: string,
    password: string,
  ): Promise<ShufersalSession> {
    const session = new ShufersalSession(
      () => this.openBrowserPage(),
      { username, password },
      { transport: this.options.transport, fetch: this.options.fetch },
    );
    if (session.activeTransport === 'browser') {
      await session.openBrowserPage();
    }
    return session;
  }

  protected async openBrowserPage(): Promise<BrowserPage> {
    const browser = await this.getBrowser();
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    return { context, page };
  }

  async terminate(): Promise<void> {
    if (this.browser && !this.options.browser) {
      await this.browser.close();
    }
    this.browser = undefined;
  }

  static parseReceipt(receiptText: string): ReceiptDetails {
    return parseReceipt(receiptText);
  }

  private async getBrowser(): Promise<Browser> {
    if (this.browser) {
      return this.browser;
    }
    this.browserConnecting ??= this.connectBrowser();
    try {
      this.browser = await this.browserConnecting;
      return this.browser;
    } finally {
      this.browserConnecting = undefined;
    }
  }

  private async connectBrowser(): Promise<Browser> {
    const { browser } = this.options;
    if (typeof browser === 'function') {
      return browser();
    }
    if (browser) {
      console.log('Using externally provided browser instance');
      return browser;
    }
    if (this.options.browserWSEndpoint) {
      console.log(
        'Connecting to remote Chrome at:',
        this.options.browserWSEndpoint,
      );
      return puppeteer.connect({
        browserWSEndpoint: this.options.browserWSEndpoint,
      });
    }
    console.log('Launching local Chrome from:', this.options.executablePath);
    return puppeteer.launch({
      executablePath: this.options.executablePath,
      headless: 'headless' in this.options ? this.options.headless : true,
      args: this.options.chromiumArgs,
    });
  }
}
