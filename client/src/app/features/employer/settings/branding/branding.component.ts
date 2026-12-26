import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TenantBrandingService } from '@core/services/tenant-branding.service';
import { UserService } from '@core/services/user.service';
import { DashboardService } from '@core/services/dashboard.service';
import { ApiMessages } from '@core/constants/api-messages';
import { AppRoutes } from '@core/constants/app-routes';
import { getInitials } from '@core/utils/format.utils';
import {
  BreadcrumbItem,
  FastBreadcrumbsComponent,
  FastButtonComponent,
  FastColorPickerComponent,
  FastIconComponent,
  FastIconNode,
  FastSegmentedControlComponent,
  FastUiToastService,
  SegmentedItem,
} from '@primecoderin/fast-ui-angular';
import {
  Bell,
  Eye,
  FileText,
  Home,
  Image as ImageIcon,
  Info,
  MessageSquare,
  Palette,
  RefreshCw,
  Upload,
  UserPlus,
  Users,
} from 'lucide';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';

export interface ColorPalette {
  name: string;
  primary: string;
  secondary: string;
}

interface PreviewActivityItem {
  icon: FastIconNode;
  label: string;
  sub: string;
}

interface PreviewNavItem {
  icon: FastIconNode;
  label: string;
  active: boolean;
}

type AssetSlot = 'logo' | 'logoDark' | 'favicon';

const ALLOWED_BRANDING_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ico']);
const MAX_BRANDING_FILE_BYTES = 5 * 1024 * 1024;

/**
 * White-label employer branding settings component.
 * Allows administrators to customize theme colors, upload light/dark logos, and configure favicons.
 */
@Component({
  selector: 'app-employer-branding-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastBreadcrumbsComponent,
    FastButtonComponent,
    FastColorPickerComponent,
    FastIconComponent,
    FastSegmentedControlComponent,
    BrandMarkComponent,
  ],
  templateUrl: './branding.component.html',
})
export class BrandingComponent implements OnInit {
  private readonly brandingService = inject(TenantBrandingService);
  private readonly dashboardService = inject(DashboardService);
  private readonly toastService = inject(FastUiToastService);
  private readonly destroyRef = inject(DestroyRef);
  public readonly userService = inject(UserService);

  private readonly logoUploadInput = viewChild<ElementRef<HTMLInputElement>>('logoUploadInput');
  private readonly logoDarkUploadInput = viewChild<ElementRef<HTMLInputElement>>('logoDarkUploadInput');
  private readonly faviconUploadInput = viewChild<ElementRef<HTMLInputElement>>('faviconUploadInput');

  protected readonly refreshIcon = RefreshCw;
  protected readonly paletteIcon = Palette;
  protected readonly uploadIcon = Upload;
  protected readonly eyeIcon = Eye;
  protected readonly imageIcon = ImageIcon;
  protected readonly bellIcon = Bell;
  protected readonly infoIcon = Info;

  readonly previewNavItems: readonly PreviewNavItem[] = [
    { icon: Home, label: 'Overview', active: true },
    { icon: FileText, label: 'Documents', active: false },
    { icon: MessageSquare, label: 'Conversations', active: false },
    { icon: Users, label: 'Employees', active: false },
  ];

  readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => {
    const slug = this.userService.activeTenant()?.tenantSlug;
    return [
      {
        label: 'Workspace',
        href: slug ? AppRoutes.WorkspaceEmployerDashboard(slug) : undefined,
      },
      { label: 'Branding & Theme' },
    ];
  });

  readonly primarySwatches: readonly string[] = [
    '#4f46e5', '#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e',
  ];

  readonly secondarySwatches: readonly string[] = [
    '#10b981', '#8b5cf6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185',
  ];

  readonly previewModeItems: readonly SegmentedItem[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  primaryColor = signal<string>('#6366F1');
  secondaryColor = signal<string>('#10B981');
  previewMode = signal<'light' | 'dark'>('light');

  logoFile = signal<File | null>(null);
  logoFileDark = signal<File | null>(null);
  faviconFile = signal<File | null>(null);

  logoPreviewUrl = signal<string | null>(null);
  logoDarkPreviewUrl = signal<string | null>(null);
  faviconPreviewUrl = signal<string | null>(null);

  isSaving = signal(false);

  stats = signal([
    { label: 'Documents', value: '12', delta: '+4 recent' },
    { label: 'Conversations', value: '28', delta: '+8 recent' },
    { label: 'Employees', value: '6', delta: '+2 recent' },
  ]);

  recentActivity = signal<PreviewActivityItem[]>([
    { icon: FileText, label: 'Company Handbook.pdf', sub: 'Uploaded recently' },
    { icon: MessageSquare, label: 'Benefits & Leave Discussion', sub: 'Active inquiry' },
    { icon: UserPlus, label: 'New employee joined', sub: 'Workspace member' },
  ]);

  readonly suggestedPalettes: readonly ColorPalette[] = [
    { name: 'Indigo', primary: '#6366F1', secondary: '#8B5CF6' },
    { name: 'Sky', primary: '#0EA5E9', secondary: '#38BDF8' },
    { name: 'Emerald', primary: '#10B981', secondary: '#34D399' },
    { name: 'Amber', primary: '#F59E0B', secondary: '#FBBF24' },
    { name: 'Rose', primary: '#F43F5E', secondary: '#FB7185' },
  ];

  readonly userName = computed(() => this.userService.currentUser()?.displayName || 'Workspace Admin');
  readonly userInitials = computed(() => getInitials(this.userService.currentUser()?.displayName, 'AD'));
  readonly workspaceLabel = computed(() => this.userService.activeTenantName() || 'Normora');
  readonly mockupSidebarLogoUrl = computed(() => this.logoDarkPreviewUrl() || this.logoPreviewUrl());

  private readonly ownedObjectUrls = new Map<AssetSlot, string>();

  constructor() {
    effect(() => {
      const current = this.brandingService.currentBranding();
      if (!current) return;

      if (current.primaryColor) this.primaryColor.set(current.primaryColor);
      if (current.secondaryColor) this.secondaryColor.set(current.secondaryColor);
      if (!this.logoFile()) this.logoPreviewUrl.set(current.logoUrl ?? null);
      if (!this.logoFileDark()) this.logoDarkPreviewUrl.set(current.logoUrlDark ?? null);
      if (!this.faviconFile()) this.faviconPreviewUrl.set(current.faviconUrl ?? null);
    });

    this.destroyRef.onDestroy(() => {
      for (const url of this.ownedObjectUrls.values()) {
        URL.revokeObjectURL(url);
      }
      this.ownedObjectUrls.clear();
    });
  }

  ngOnInit(): void {
    this.dashboardService
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res.data?.stats) {
            const s = res.data.stats;
            this.stats.set([
              { label: 'Documents', value: s.totalDocuments.toString(), delta: `${s.documentsTrend >= 0 ? '+' : ''}${s.documentsTrend} recent` },
              { label: 'Conversations', value: s.totalQuestions.toString(), delta: `${s.questionsTrend >= 0 ? '+' : ''}${s.questionsTrend} recent` },
              { label: 'Employees', value: s.totalEmployees.toString(), delta: `${s.employeesTrend >= 0 ? '+' : ''}${s.employeesTrend} recent` },
            ]);
          }
          if (res.data?.recentDocuments && res.data.recentDocuments.length > 0) {
            this.recentActivity.set(
              res.data.recentDocuments.slice(0, 3).map(d => ({
                icon: d.type.toLowerCase() === 'pdf' ? FileText : FileText,
                label: d.name,
                sub: `${d.category} · ${d.status}`,
              }))
            );
          }
        },
        error: () => {
          // Live preview falls back to representative sample metrics if dashboard summary fails.
        },
      });
  }

  applyPalette(palette: ColorPalette): void {
    this.primaryColor.set(palette.primary);
    this.secondaryColor.set(palette.secondary);
  }

  resetToDefault(): void {
    this.primaryColor.set('#6366F1');
    this.secondaryColor.set('#10B981');
  }

  onPreviewModeChange(mode: string): void {
    if (mode === 'light' || mode === 'dark') {
      this.previewMode.set(mode);
    }
  }

  triggerLogoUpload(): void {
    this.logoUploadInput()?.nativeElement.click();
  }

  triggerLogoDarkUpload(): void {
    this.logoDarkUploadInput()?.nativeElement.click();
  }

  triggerFaviconUpload(): void {
    this.faviconUploadInput()?.nativeElement.click();
  }

  onLogoFileChange(event: Event): void {
    this.handleAssetSelected(event, 'logo');
  }

  onLogoDarkFileChange(event: Event): void {
    this.handleAssetSelected(event, 'logoDark');
  }

  onFaviconFileChange(event: Event): void {
    this.handleAssetSelected(event, 'favicon');
  }

  removeLogo(): void {
    this.revokeSlotUrl('logo');
    this.logoFile.set(null);
    this.logoPreviewUrl.set(null);
    this.clearInput(this.logoUploadInput()?.nativeElement);
  }

  removeLogoDark(): void {
    this.revokeSlotUrl('logoDark');
    this.logoFileDark.set(null);
    this.logoDarkPreviewUrl.set(null);
    this.clearInput(this.logoDarkUploadInput()?.nativeElement);
  }

  removeFavicon(): void {
    this.revokeSlotUrl('favicon');
    this.faviconFile.set(null);
    this.faviconPreviewUrl.set(null);
    this.clearInput(this.faviconUploadInput()?.nativeElement);
  }

  save(): void {
    this.isSaving.set(true);
    const formData = new FormData();
    formData.append('primaryColor', this.primaryColor());
    formData.append('secondaryColor', this.secondaryColor());

    const logo = this.logoFile();
    const logoDark = this.logoFileDark();
    const favicon = this.faviconFile();

    if (logo) formData.append('logoFile', logo);
    if (logoDark) formData.append('logoFileDark', logoDark);
    if (favicon) formData.append('faviconFile', favicon);

    this.brandingService
      .updateBranding(formData)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.revokeAllOwnedObjectUrls();
          this.logoFile.set(null);
          this.logoFileDark.set(null);
          this.faviconFile.set(null);
          this.clearInput(this.logoUploadInput()?.nativeElement);
          this.clearInput(this.logoDarkUploadInput()?.nativeElement);
          this.clearInput(this.faviconUploadInput()?.nativeElement);

          if (res?.data) {
            this.logoPreviewUrl.set(res.data.logoUrl ?? null);
            this.logoDarkPreviewUrl.set(res.data.logoUrlDark ?? null);
            this.faviconPreviewUrl.set(res.data.faviconUrl ?? null);
          }

          this.toastService.success(ApiMessages.BrandingSaved.detail);
          this.isSaving.set(false);
        },
        error: () => {
          this.toastService.error(ApiMessages.BrandingSaveFailed.detail);
          this.isSaving.set(false);
        },
      });
  }

  private handleAssetSelected(event: Event, slot: AssetSlot): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!this.isValidBrandingAsset(file)) {
      this.toastService.error(ApiMessages.BrandingUnsupportedFormat.detail);
      this.clearInput(input);
      return;
    }

    const previewUrl = this.replaceSlotObjectUrl(slot, file);
    if (slot === 'logo') {
      this.logoFile.set(file);
      this.logoPreviewUrl.set(previewUrl);
    } else if (slot === 'logoDark') {
      this.logoFileDark.set(file);
      this.logoDarkPreviewUrl.set(previewUrl);
    } else {
      this.faviconFile.set(file);
      this.faviconPreviewUrl.set(previewUrl);
    }

    this.clearInput(input);
  }

  private isValidBrandingAsset(file: File): boolean {
    if (file.size <= 0 || file.size > MAX_BRANDING_FILE_BYTES) {
      return false;
    }
    const dotIndex = file.name.lastIndexOf('.');
    if (dotIndex < 0) return false;
    const ext = file.name.slice(dotIndex).toLowerCase();
    return ALLOWED_BRANDING_EXTENSIONS.has(ext);
  }

  private replaceSlotObjectUrl(slot: AssetSlot, file: File): string {
    this.revokeSlotUrl(slot);
    const nextUrl = URL.createObjectURL(file);
    this.ownedObjectUrls.set(slot, nextUrl);
    return nextUrl;
  }

  private revokeSlotUrl(slot: AssetSlot): void {
    const existing = this.ownedObjectUrls.get(slot);
    if (existing) {
      URL.revokeObjectURL(existing);
      this.ownedObjectUrls.delete(slot);
    }
  }

  private revokeAllOwnedObjectUrls(): void {
    for (const url of this.ownedObjectUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.ownedObjectUrls.clear();
  }

  private clearInput(input?: HTMLInputElement): void {
    if (input) {
      input.value = '';
    }
  }
}
