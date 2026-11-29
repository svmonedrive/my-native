/** What the dialog returns: the file name plus the cost figures stored in the lot's `info`. */
export interface NewLot {
  name: string;
  giCost: number;
  transportCost: number;
  unloadCost: number;
  gstCost: number;
  additionalCost: number;
  totalCost: number;
}
