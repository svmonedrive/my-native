import { Component, computed, input } from '@angular/core';

import { formatAppDate, parseAppDate } from '../../../../date-format';
import { ShopSettings } from '../../../../directives';
import { BANK_FD_PERCENT, bankFdInterest } from '../../sell-story-dialog/sell-story';
import { BusinessFdChartComponent } from '../business-fd-chart';
import { ItemTimeline, addDays, businessSales, itemProfits, profitSteps, rupees, startOfDay } from '../business-fd';

/**
 * Business vs bank FD for this year: the profit of every sale (all items, all lots; sale price - the lot's neutral
 * price, so before the shop's running costs) against simple interest at BANK_FD_PERCENT on the shop's whole
 * capital. Both count from 1 Jan, or from `capitalSince` when that is later.
 */
@Component({
  selector: 'app-business-fd-report',
  imports: [BusinessFdChartComponent],
  templateUrl: './business-fd-report.component.html',
  styleUrl: './business-fd-report.component.scss',
})
export class BusinessFdReportComponent {
  readonly settings = input.required<ShopSettings>();
  readonly items = input.required<ItemTimeline[]>();

  protected readonly Math = Math;
  protected readonly rupees = rupees;
  protected readonly formatAppDate = formatAppDate;
  protected readonly fdPercent = BANK_FD_PERCENT;
  protected readonly today = addDays(startOfDay(new Date()), 1);
  protected readonly yearEnd = new Date(new Date().getFullYear() + 1, 0, 1);

  protected readonly start = computed(() => {
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const since = parseAppDate(this.settings().capitalSince);
    return since && since > yearStart ? since : yearStart;
  });

  protected readonly sales = computed(() => businessSales(this.items(), this.start(), this.today));
  protected readonly steps = computed(() => profitSteps(this.sales()));
  protected readonly byItem = computed(() => itemProfits(this.sales()));
  protected readonly business = computed(() => this.steps().at(-1)?.profitSoFar ?? 0);
  protected readonly fdNow = computed(() => bankFdInterest(this.settings().capital, this.start(), this.today));
  protected readonly fdYearEnd = computed(() => bankFdInterest(this.settings().capital, this.start(), this.yearEnd));
  protected readonly fdPerDay = computed(() => Math.round((this.settings().capital * BANK_FD_PERCENT) / 100 / 365));
  protected readonly gap = computed(() => Math.round((this.business() - this.fdNow()) * 100) / 100);
}
