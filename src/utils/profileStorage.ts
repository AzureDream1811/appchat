export interface UserProfileData {
  displayName: string;
  avatarUrl: string;
  bannerUrl: string;
  bannerGradient: string;
  bio: string;
}

export const BANNER_GRADIENTS = [
  {
    id: "blue",
    label: "Xanh",
    className: "from-[#0068ff] via-blue-500 to-sky-400",
  },
  {
    id: "sunset",
    label: "Hoàng hôn",
    className: "from-orange-500 via-rose-500 to-pink-500",
  },
  {
    id: "emerald",
    label: "Ngọc lục bảo",
    className: "from-emerald-500 via-teal-500 to-cyan-500",
  },
  {
    id: "indigo",
    label: "Tím đậm",
    className: "from-indigo-600 via-purple-600 to-violet-500",
  },
  {
    id: "slate",
    label: "Tối giản",
    className: "from-slate-700 via-slate-600 to-slate-500",
  },
] as const;

const PROFILE_STORAGE_PREFIX = "appchat.profile.";

export function getDefaultAvatarUrl(username: string): string {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`;
}

export function getDefaultProfile(username: string): UserProfileData {
  return {
    displayName: username,
    avatarUrl: getDefaultAvatarUrl(username),
    bannerUrl: "",
    bannerGradient: BANNER_GRADIENTS[0].className,
    bio: "",
  };
}

export function loadUserProfile(username: string): UserProfileData {
  const fallback = getDefaultProfile(username);
  try {
    const raw = localStorage.getItem(
      `${PROFILE_STORAGE_PREFIX}${username.toLocaleLowerCase()}`,
    );
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserProfileData>;
    return {
      displayName: parsed.displayName?.trim() || fallback.displayName,
      avatarUrl: parsed.avatarUrl || fallback.avatarUrl,
      bannerUrl: parsed.bannerUrl ?? "",
      bannerGradient: parsed.bannerGradient || fallback.bannerGradient,
      bio: parsed.bio ?? "",
    };
  } catch {
    return fallback;
  }
}

export function saveUserProfile(
  username: string,
  profile: UserProfileData,
): void {
  try {
    localStorage.setItem(
      `${PROFILE_STORAGE_PREFIX}${username.toLocaleLowerCase()}`,
      JSON.stringify(profile),
    );
  } catch (error) {
    console.error("Không thể lưu hồ sơ cá nhân:", error);
  }
}
