import {
  BotAbstract,
  ParamsValue,
  SpecialEvents,
} from '@growchief/shared-backend/bots/bots.interface';
import { Page } from 'patchright';
import { expect } from 'patchright/test';
import { EnrichmentReturn } from '@growchief/shared-backend/enrichment/enrichment.interface';

export class XProvider extends BotAbstract {
  identifier = 'x';
  label = 'X (Formerly Twitter)';
  initialPage = 'https://x.com';
  disconnectedElement = `//a[contains(@href, "/login")]`;
  delay = 1800000;
  preventLoadingImages = false;
  headful = true;
  urlRegex = /https:\/\/x\.com\/(.*?)/;

  async processLead(params: ParamsValue) {
    return {
      firstName: '',
      lastName: '',
      picture: '',
      degree: 0,
      pending: true,
    };
  }

  async login(params: {
    page: Page;
    cursor: SpecialEvents;
  }): Promise<{ picture: string; name: string; id: string } | false> {
    const { page, cursor } = params;
    await page.goto('https://x.com');
    await page.locator(`//a[contains(@href, "/login")]`).waitFor();
    await cursor.click(`//a[contains(@href, "/login")]`);
    await page.locator(`[autocomplete="username"]`).waitFor();
    await expect(page.locator(`[autocomplete="username"]`)).toBeVisible();
    cursor.startMouse();

    try {
      await page.locator('.DraftEditor-editorContainer').first().waitFor({
        timeout: 360000,
      });
    } catch (err) {
      return false;
    }

    cursor.endMouse();

    return { picture: '', name: '', id: '' };
  }
}
