import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import AccountDetails from "../../components/profile/AccountDetails";
import IncomeForm from "../../components/profile/IncomeForm";
import NotificationsCard from "../../components/profile/NotificationsCard";
import PersonalDetails from "../../components/profile/PersonalDetails";
import ProfileCard from "../../components/profile/ProfileCard";
import Section from "../../components/profile/Section";
import SecurityCard from "../../components/profile/SecurityCard";
import SupportCard from "../../components/profile/SupportCard";
import WalletsList from "../../components/profile/WalletsList";

import { kycService } from "../../services/kycService";
import { salaryAccountService } from "../../services/salaryAccountService";
import { setupService } from "../../services/setupService";
import { userService } from "../../services/userService";
import { walletService } from "../../services/walletService";
import { getUser } from "../../utils/authStorage";
import { normalizeAccount } from "../../utils/dashboardData";
import { normalizeWalletList } from "../../utils/destinationData";
import getErrorMessage from "../../utils/getErrorMessage";
import { resizeImage } from "../../utils/image";
import { isKycApproved } from "../../utils/kycGate";
import { isDemo } from "../../utils/localStore";
import { normalizeProfile } from "../../utils/profileData";

const EMPTY = []; // stable reference, so the form defaults don't change on every render
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function Profile() {
  const queryClient = useQueryClient();
  const user = getUser("user") ?? {};

  const profileQ = useQuery({ queryKey: ["profile"], queryFn: userService.profile });
  const accountQ = useQuery({ queryKey: ["salary-account"], queryFn: salaryAccountService.get });
  const walletsQ = useQuery({ queryKey: ["wallets"], queryFn: walletService.list });
  const incomeQ = useQuery({ queryKey: ["setup-income"], queryFn: setupService.getIncome });
  const countriesQ = useQuery({ queryKey: ["kyc-countries"], queryFn: kycService.getCountries, staleTime: Infinity });
  const kycQ = useQuery({ queryKey: ["kyc-status"], queryFn: kycService.getStatus });

  const profile = normalizeProfile(profileQ.data, user);
  const account = normalizeAccount(accountQ.data);
  const wallets = normalizeWalletList(walletsQ.data);
  const countries = countriesQ.data ?? EMPTY;

  const raw = incomeQ.data?.income ?? incomeQ.data;
  const income = raw?.employerName
    ? { employerName: raw.employerName, monthlyAmount: Number(raw.monthlyAmount) || 0, paydayDay: Number(raw.paydayDay) || 0 }
    : null;

  // Locked only when the server itself says KYC is approved (not in local demo mode).
  const verified = isKycApproved(kycQ.data) === true && !isDemo();
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Your profile";
  const tier = profile.tier ?? (verified ? "Tier 2" : "Tier 1");

  const upload = useMutation({
    mutationFn: async (file) => userService.uploadImage(await resizeImage(file)),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Profile photo updated");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: userService.removeImage,
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Profile photo removed");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const pickPhoto = (file) => {
    if (!IMAGE_TYPES.includes(file.type)) return toast.error("Use a PNG, JPG or WebP image");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be 5MB or smaller");
    upload.mutate(file);
  };

  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">Profile & Setting</h1>
      <Breadcrumb items={[{ label: "Dashboard", to: "/dashboard" }, { label: "Profile & Setting" }]} />

      <div className="mt-6 grid gap-4 rounded-[28px] border border-line bg-white p-3 sm:p-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="space-y-4">
          <ProfileCard
            name={fullName}
            tier={tier}
            accountId={profile.accountId}
            memberSince={profile.memberSince}
            image={profile.image}
            uploading={upload.isPending || remove.isPending}
            onPick={pickPhoto}
            onRemove={() => remove.mutate()}
          />

          <div className="rounded-3xl bg-slate-50 p-2">
            <Section title="Account Details">
              <AccountDetails account={account} fallbackName={fullName} />
            </Section>
            <Section title="Wallets">
              <WalletsList wallets={wallets} />
            </Section>
            <Section title="Here to help">
              <SupportCard />
            </Section>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-50 p-2">
          <Section title="Personal details">
            <PersonalDetails profile={profile} countries={countries} namesLocked={verified} />
          </Section>
          <Section title="Salary Income Source">
            <IncomeForm income={income} />
          </Section>
          <Section title="Notifications">
            <NotificationsCard />
          </Section>
          <Section title="Security">
            <SecurityCard passwordUpdatedAt={profile.passwordUpdatedAt} />
          </Section>
        </div>
      </div>
    </PageContainer>
  );
}