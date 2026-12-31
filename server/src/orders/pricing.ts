export type MenuItem = {
  code: string;
  shack: string;
  section: string;
  name: string;
  station: string | null;
  price: number | null;
  happyHourPrice: number | null;
  happyHourMarked: boolean;
  gstRate: number | null;
};

// India is always 5 hours 30 minutes ahead of UTC.
export function isHappyHour(time: Date): boolean {
  const hour = new Date(time.getTime() + 330 * 60_000).getUTCHours();
  return hour >= 16 && hour < 19; // 4:00 pm to 6:59 pm
}

export function priceLine(item: MenuItem, quantity: number, time: Date) {
  let rupees = item.price!;
  let happyHour = false;
  if (item.section === "BAR" && isHappyHour(time)) {
    // A price in the menu file wins. "HH" with no price means 70%, to the nearest Rs 10.
    const offer =
      item.happyHourPrice ??
      (item.happyHourMarked ? Math.round((item.price! * 7) / 100) * 10 : null);
    if (offer !== null) {
      rupees = offer;
      happyHour = true;
    }
  }
  const unitPricePaise = rupees * 100;
  const gstPaise = Math.round((unitPricePaise * quantity * item.gstRate!) / 100);
  return { unitPricePaise, happyHour, gstRate: item.gstRate!, gstPaise };
}
