import { describe, expect, it } from 'vitest';
import { launchConfig, getDefaultRuntimeSettings } from '@/config/launch';
import { twentyConfig } from '@/config/twenty';

describe('core config defaults', () => {
  it('hides challenge price and disables Meta Purchase on welcome by default', () => {
    expect(launchConfig.flags.showPriceOnChallenge).toBe(false);
    expect(launchConfig.analytics.fireMetaPurchaseOnWelcome).toBe(false);
    expect(launchConfig.offer.priceNumeric).toBe(1182);
    expect(getDefaultRuntimeSettings().launchPhase).toBe('desafio');
  });

  it('uses national phone format and expected Twenty defaults', () => {
    expect(twentyConfig.phoneFormat).toBe('national');
    expect(twentyConfig.baseUrl).toBe('https://ingles-descomplicado.crm.derico.dev');
  });
});
