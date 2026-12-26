import { ChangeDetectionStrategy, Component, TemplateRef, computed, input, output, signal, viewChild } from '@angular/core';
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
import { BillingInvoiceItem } from '../../models/subscription.models';

type InvoiceTableRow = {
  id: string;
  invoiceNumber: string;
  date: Date;
  tier: string;
  amount: string;
  currency: string;
  cycle: string;
  status: 'Paid' | 'Pending' | 'Failed';
  pdfUrl?: string;
};

@Component({
  selector: 'app-subscription-invoices',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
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

  sortState = signal<DataTableSort | null>(null);

  readonly trackByInvoiceId = (row: InvoiceTableRow): string => row.id;

  readonly sortedRows = computed<InvoiceTableRow[]>(() => {
    const rows: InvoiceTableRow[] = this.invoices().map(inv => ({ ...inv }));
    const sort = this.sortState();
    if (!sort) return rows;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === 'date') {
        return (new Date(a.date).getTime() - new Date(b.date).getTime()) * factor;
      }
      if (sort.key === 'tier') {
        return a.tier.localeCompare(b.tier) * factor;
      }
      return a.invoiceNumber.localeCompare(b.invoiceNumber) * factor;
    });
  });

  readonly columns = computed<readonly DataTableColumn<InvoiceTableRow>[]>(() => [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      sortable: true,
      cellClassName: 'font-bold text-slate-900 dark:text-white',
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      cellTemplate: this.dateTpl(),
    },
    {
      key: 'tier',
      header: 'Plan Tier',
      sortable: true,
    },
    {
      key: 'amount',
      header: 'Amount',
      cellTemplate: this.amountTpl(),
    },
    {
      key: 'cycle',
      header: 'Billing Cycle',
    },
    {
      key: 'status',
      header: 'Status',
      cellTemplate: this.statusTpl(),
    },
    {
      key: 'receipt',
      header: 'Receipt',
      align: 'end',
      cellTemplate: this.actionTpl(),
    },
  ]);
}
