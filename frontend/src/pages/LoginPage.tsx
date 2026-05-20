import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import { useLogin } from "../api/hooks/useAuth";

const schema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof schema>;

const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const login = useLogin();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: LoginForm) => {
    login.mutate({ email: data.email!, password: data.password! });
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: isDark
          ? "linear-gradient(135deg, #0F172A 0%, #0C1628 50%, #111827 100%)"
          : "linear-gradient(135deg, #F8FAFC 0%, #E0F2FE 50%, #F0F9FF 100%)",
        px: 2,
        transition: "background 300ms ease",
      }}
    >
      {/* Background decoration — top right */}
      <Box
        sx={{
          position: "fixed",
          top: -100,
          right: -100,
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: isDark
            ? "radial-gradient(circle, rgba(56,189,248,0.08) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(3,105,161,0.12) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />
      {/* Background decoration — bottom left */}
      <Box
        sx={{
          position: "fixed",
          bottom: -100,
          left: -100,
          width: 500,
          height: 500,
          borderRadius: "50%",
          background: isDark
            ? "radial-gradient(circle, rgba(56,189,248,0.05) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(15,23,42,0.06) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <Card
        sx={{
          width: "100%",
          maxWidth: 480,
          p: 1,
          background: isDark
            ? "rgba(30,41,59,0.85)"
            : "rgba(255,255,255,0.85)",
          backdropFilter: "blur(20px)",
          border: isDark
            ? "1px solid rgba(148,163,184,0.15)"
            : "1px solid rgba(255,255,255,0.6)",
          boxShadow: isDark
            ? "0 20px 40px rgba(0,0,0,0.4)"
            : "0 20px 40px rgba(0,0,0,0.12)",
        }}
      >
        <CardContent sx={{ p: 4 }}>
          {/* Logo */}
          <Box sx={{ textAlign: "center", mb: 4 }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 3,
                background: "linear-gradient(135deg, #0369A1 0%, #0F172A 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mx: "auto",
                mb: 2,
                boxShadow: "0 8px 24px rgba(3,105,161,0.3)",
              }}
            >
              <Typography sx={{ color: "#fff", fontWeight: 800, fontSize: "1.25rem" }}>
                TF
              </Typography>
            </Box>
            <Typography
              variant="h2"
              sx={{
                fontWeight: 800,
                color: "text.primary",
                mb: 0.5,
                letterSpacing: "-0.02em",
              }}
            >
              TaskFlow
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Sign in to your workspace
            </Typography>
          </Box>

          {/* Form */}
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Box sx={{ mb: 2 }}>
              <Typography
                component="label"
                sx={{
                  display: "block",
                  fontWeight: 500,
                  fontSize: "0.875rem",
                  color: "text.primary",
                  mb: 0.75,
                }}
              >
                Email address
              </Typography>
              <TextField
                {...register("email")}
                fullWidth
                type="email"
                placeholder="you@example.com"
                error={!!errors.email}
                helperText={errors.email?.message}
                sx={{
                  "& .MuiOutlinedInput-root": { height: 48 },
                }}
              />
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography
                component="label"
                sx={{
                  display: "block",
                  fontWeight: 500,
                  fontSize: "0.875rem",
                  color: "text.primary",
                  mb: 0.75,
                }}
              >
                Password
              </Typography>
              <TextField
                {...register("password")}
                fullWidth
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                error={!!errors.password}
                helperText={errors.password?.message}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword((s) => !s)}
                          edge="end"
                          sx={{ cursor: "pointer" }}
                        >
                          {showPassword ? (
                            <VisibilityOffRoundedIcon fontSize="small" />
                          ) : (
                            <VisibilityRoundedIcon fontSize="small" />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  "& .MuiOutlinedInput-root": { height: 48 },
                }}
              />
            </Box>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={login.isPending}
              sx={{
                height: 48,
                fontSize: "1rem",
                fontWeight: 600,
                background: "linear-gradient(135deg, #0369A1 0%, #0F172A 100%)",
                cursor: "pointer",
                "&:hover": {
                  background: "linear-gradient(135deg, #0284C7 0%, #1E293B 100%)",
                },
              }}
            >
              {login.isPending ? (
                <CircularProgress size={20} sx={{ color: "#fff" }} />
              ) : (
                "Sign In"
              )}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LoginPage;
