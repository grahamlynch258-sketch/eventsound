declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: {
        sitekey: string;
        appearance?: "always" | "execute" | "interaction-only";
        callback: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: (code?: string | number) => boolean | void;
        "timeout-callback"?: () => void;
        "unsupported-callback"?: () => void;
      }) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    eventsoundAnalyticsEligible?: boolean;
  }
}
export {};
