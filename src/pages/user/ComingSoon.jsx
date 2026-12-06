import PageContainer from "../../components/common/PageContainer";

export default function ComingSoon({ title }) {
  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">{title}</h1>
      <p className="mt-2 text-sm text-muted">This page is coming soon.</p>
    </PageContainer>
  );
}