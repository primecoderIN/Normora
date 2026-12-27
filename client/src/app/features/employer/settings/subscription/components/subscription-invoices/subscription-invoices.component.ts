import { ChangeDetectionStrategy, Component, TemplateRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  DataTableColumn,
  DataTableSort,
  FastButtonComponent,
  FastCardComponent,
  FastDataTableComponent,
  FastEmptyStateComponent,
  FastIconComponent,
  FastStatusBadgeComponent,
} from '@primecoderin/fast-ui-angular';
import { ArrowLeft, Download, FileText, Receipt } from 'lucide';
import { sanitizeCsvValue } from '@core/utils/format.utils';
import { BillingInvoiceItem } from '../../models/subscription.models';

type InvoiceTableRow = {
  id: string;
  invoiceNumber: string;
  date: string;
  tier: string;
  amount: string;
  currency: string;
  cycle: string;
  status: 'Paid' | 'Pending' | 'Failed';
  raw: BillingInvoiceItem;
};

@Component({
  selector: 'app-subscription-invoices',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DatePipe],
  imports: [
    CommonModule,
    DatePipe,
    FastButtonComponent,
    FastCardComponent,
    FastDataTableComponent,
    FastEmptyStateComponent,
    FastIconComponent,
    FastStatusBadgeComponent,
  ],
  templateUrl: './subscription-invoices.component.html'
})
export class SubscriptionInvoicesComponent {
  private readonly datePipe = inject(DatePipe);

  protected readonly arrowLeftIcon = ArrowLeft;
  protected readonly downloadIcon = Download;
  protected readonly receiptIcon = Receipt;
  protected readonly fileTextIcon = FileText;

  invoices = input<BillingInvoiceItem[]>([]);
  title = input<string>('Billing & Transaction History');
  description = input<string>('Review your past invoices, receipts, and payment transactions.');
  isCardView = input<boolean>(false);

  onDownloadInvoice = output<BillingInvoiceItem>();
  onBackToOverview = output<void>();

  dateTpl = viewChild<TemplateRef<{ $implicit: InvoiceTableRow; row: InvoiceTableRow }>>('dateTpl');
  amountTpl = viewChild<TemplateRef<{ $implicit: InvoiceTableRow; row: InvoiceTableRow }>>('amountTpl');
  statusTpl = viewChild<TemplateRef<{ $implicit: InvoiceTableRow; row: InvoiceTableRow }>>('statusTpl');
  actionTpl = viewChild<TemplateRef<{ $implicit: InvoiceTableRow; row: InvoiceTableRow }>>('actionTpl');

  sortsState = signal<readonly DataTableSort[]>([]);

  readonly trackByInvoiceId = (row: InvoiceTableRow): string => row.id;

  readonly rows = computed<InvoiceTableRow[]>(() =>
    this.invoices().map(inv => {
      const parsed = new Date(inv.date);
      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        date: Number.isNaN(parsed.getTime()) ? String(inv.date) : parsed.toISOString(),
        tier: inv.tier,
        amount: inv.amount,
        currency: inv.currency,
        cycle: inv.cycle,
        status: inv.status,
        raw: inv,
      };
    })
  );

  readonly columns = computed<readonly DataTableColumn<InvoiceTableRow>[]>(() => [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.invoiceNumber),
      cellClassName: 'font-bold text-slate-900 dark:text-white',
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      accessor: (row) => this.datePipe.transform(row.date, 'yyyy-MM-dd') ?? '',
      cellTemplate: this.dateTpl(),
    },
    {
      key: 'tier',
      header: 'Plan Tier',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.tier),
    },
    {
      key: 'amount',
      header: 'Amount',
      accessor: (row) => sanitizeCsvValue(row.amount),
      cellTemplate: this.amountTpl(),
    },
    {
      key: 'cycle',
      header: 'Billing Cycle',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.cycle),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      accessor: (row) => sanitizeCsvValue(row.status),
      cellTemplate: this.statusTpl(),
    },
    {
      key: 'receipt',
      header: 'Receipt',
      align: 'end',
      pinned: 'end',
      accessor: () => '',
      cellTemplate: this.actionTpl(),
    },
  ]);
}
