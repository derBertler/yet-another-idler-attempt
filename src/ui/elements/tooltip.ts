const TOOLTIP_GAP = 8;
const VIEWPORT_MARGIN = 8;

export function bindTooltipPositioning(
  trigger: HTMLElement,
  tooltip: HTMLElement,
) {
  const updatePosition = () => positionTooltip(trigger, tooltip);

  trigger.addEventListener("pointerenter", updatePosition);
  trigger.addEventListener("focusin", updatePosition);
  window.addEventListener("resize", updatePosition);
  window.addEventListener(
    "scroll",
    () => {
      if (trigger.matches(":hover, :focus-within")) updatePosition();
    },
    { passive: true, capture: true },
  );
}

function positionTooltip(trigger: HTMLElement, tooltip: HTMLElement) {
  const triggerRect = trigger.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  const fitsBelow =
    triggerRect.bottom + TOOLTIP_GAP + tooltipRect.height <=
    window.innerHeight - VIEWPORT_MARGIN;
  const placement = fitsBelow ? "bottom" : "top";

  const idealLeft =
    triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
  const maximumLeft = window.innerWidth - tooltipRect.width - VIEWPORT_MARGIN;
  const left = Math.max(VIEWPORT_MARGIN, Math.min(idealLeft, maximumLeft));
  const top = fitsBelow
    ? triggerRect.bottom + TOOLTIP_GAP
    : triggerRect.top - tooltipRect.height - TOOLTIP_GAP;

  tooltip.dataset.tooltipPlacement = placement;
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(VIEWPORT_MARGIN, top)}px`;
  tooltip.style.setProperty(
    "--tooltip-arrow-left",
    `${triggerRect.left + triggerRect.width / 2 - left}px`,
  );
}
