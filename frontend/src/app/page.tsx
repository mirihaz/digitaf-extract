import { Container, Typography } from "@mui/material";

export default function Home() {
  return (
    <Container sx={{ py: 8 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        DigiTaf Viewer
      </Typography>
      <Typography color="text.secondary">Coming soon.</Typography>
    </Container>
  );
}
