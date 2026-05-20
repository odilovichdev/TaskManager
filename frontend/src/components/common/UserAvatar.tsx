import { Avatar, Tooltip } from "@mui/material";

interface UserAvatarProps {
  name?: string;
  avatar?: string;
  size?: number;
  showTooltip?: boolean;
}

const getInitials = (name?: string): string => {
  if (!name) return "?";
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

const stringToColor = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = ["#0369A1", "#7C3AED", "#DB2777", "#059669", "#D97706", "#DC2626"];
  return colors[Math.abs(hash) % colors.length];
};

export const UserAvatar = ({ name, avatar, size = 32, showTooltip = false }: UserAvatarProps) => {
  const avatarEl = (
    <Avatar
      src={avatar}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.375,
        fontWeight: 600,
        bgcolor: name ? stringToColor(name) : "#94A3B8",
        border: "2px solid rgba(255,255,255,0.8)",
      }}
    >
      {getInitials(name)}
    </Avatar>
  );

  if (showTooltip && name) {
    return <Tooltip title={name}>{avatarEl}</Tooltip>;
  }

  return avatarEl;
};
