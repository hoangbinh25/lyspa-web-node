export enum BirthdayFilter {
  None = 0,
  Today = 1,
  Week = 2,
  Month = 3,
}

export const BirthdayFilterOptions = [
  { value: BirthdayFilter.None, label: "Mặc định" },
  { value: BirthdayFilter.Today, label: "Hôm nay" },
  { value: BirthdayFilter.Week, label: "Trong tuần" },
  { value: BirthdayFilter.Month, label: "Trong tháng" },
];

export enum Gender {
  Male = 0,
  Female = 1,
  Other = 2,
}

export const GenderOptions = [
  { value: Gender.Other, label: "Khác" },
  { value: Gender.Male, label: "Nam" },
  { value: Gender.Female, label: "Nữ" },
];

export enum Rank {
  New = 0,
  Old = 1,
  VIP = 2,
  Loyalty = 3,
}

export const RankOptions = [
  { value: Rank.New, label: "Khách hàng mới" },
  { value: Rank.Old, label: "Khách hàng cũ" },
  { value: Rank.VIP, label: "Khách hàng VIP" },
  { value: Rank.Loyalty, label: "Khách hàng thân thiết" },
];
