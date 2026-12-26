import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Geometric Normora brand mark styled in the Fast UI React signature format:
 * dark slate rounded tile (#101d27), crisp geometric "N" monogram driven by
 * the active Fast UI primary token (or an explicit preview hex), and the gold accent dot.
 */
@Component({
  selector: 'app-brand-mark',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="0 0 32 32"
      [attr.aria-hidden]="decorative() ? 'true' : null"
      [attr.role]="decorative() ? null : 'img'"
      [attr.aria-label]="decorative() ? null : label()"
      [class]="sizeClass() + ' shrink-0 rounded-lg shadow-xs'"
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        fill="#101d27"
        stroke="rgba(255,255,255,0.14)"
        stroke-width="1"
      />
      <path
        d="M8.5 24V8h4.2l6.8 9.6V14.5h4V24h-4.2l-6.8-9.6V24h-4z"
        [attr.fill]="resolvedPrimaryFill()"
      />
      <circle
        cx="21.5"
        cy="10.25"
        r="2.25"
        fill="var(--fast-accent, #ffd400)"
      />
    </svg>
  `,
})
export class BrandMarkComponent {
  /** Tailwind size utility class, e.g. 'size-6', 'size-8', 'size-16'. */
  sizeClass = input<string>('size-8');

  /** Optional hex override (used in Branding Live Preview before saving). */
  primaryColor = input<string | null>(null);

  /** Hide from screen readers when placed adjacent to visible "Normora" wordmark text. */
  decorative = input<boolean>(true);

  /** Accessible label used when decorative is false. */
  label = input<string>('Normora');

  protected readonly resolvedPrimaryFill = computed(() => {
    const custom = this.primaryColor()?.trim();
    const base = custom || 'var(--fast-primary, #4f46e5)';
    return `color-mix(in srgb, ${base} 82%, #ffffff)`;
  });
}
