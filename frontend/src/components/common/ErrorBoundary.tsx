import { Component, ErrorInfo, ReactNode } from "react";
import { Box, Button, Typography } from "@mui/material";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import i18n from "../../i18n/i18n";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      const t = i18n.t.bind(i18n);

      return (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "60vh",
            gap: 2,
            p: 4,
            textAlign: "center",
          }}
        >
          <ErrorOutlineRoundedIcon sx={{ fontSize: 64, color: "error.main", opacity: 0.7 }} />
          <Typography variant="h3" sx={{ fontWeight: 700, color: "text.primary" }}>
            {t("common.errorTitle")}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 400 }}>
            {t("common.errorFallback")}
          </Typography>
          <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
            <Button
              variant="contained"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => window.location.reload()}
              sx={{ cursor: "pointer" }}
            >
              {t("common.reload")}
            </Button>
            <Button
              variant="outlined"
              onClick={this.handleReset}
              sx={{ cursor: "pointer" }}
            >
              {t("common.tryAgain")}
            </Button>
          </Box>
        </Box>
      );
    }

    return this.props.children;
  }
}
