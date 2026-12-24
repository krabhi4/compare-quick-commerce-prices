export const TREND_PANEL_ID = 'trend-panel'

export const trendControls = (open: boolean) => ({
  'aria-expanded': open,
  'aria-controls': open ? TREND_PANEL_ID : undefined,
})
