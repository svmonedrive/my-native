/** What the dialog returns: the file name plus the cost figures stored in the lot's `info`. */
export interface NewLot {
  name: string;
  totalItemCost: number;
  /** In kg; not part of the total cost. */
  totalItemWeight: number;
  giCost: number;
  transportCost: number;
  loadingCost: number;
  unloadCost: number;
  gstCost: number;
  additionalCost: number;
  totalCost: number;
}
