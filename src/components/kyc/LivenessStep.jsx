import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import StepShell from "./StepShell";
import Button from "../common/Button";
import { kycService } from "../../services/kycService";
import getErrorMessage from "../../utils/getErrorMessage";

export default function LivenessStep({ onApproved }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setReady(true);
      } catch {
        setCameraError("We couldn't access your camera. Allow camera permission in your browser and refresh.");
      }
    }

    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const { mutate, isPending } = useMutation({
    mutationFn: kycService.verifyLiveness,
    onSuccess: (data) => onApproved(data),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const takeShot = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return toast.error("Camera isn't ready yet. Try again.");

    // Downscale so the JPEG stays well under the 2MB API limit.
    const scale = Math.min(1, 960 / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => (blob ? mutate(blob) : toast.error("Couldn't capture the photo. Try again.")),
      "image/jpeg",
      0.85
    );
  };

  return (
    <StepShell
      title="Biometric Liveness Verification"
      desc="Ensure you are in good lighting. Look directly into the camera frame."
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-100 sm:aspect-[2/1]">
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="aspect-square h-[80%] rounded-full border-4 border-green-600 shadow-[0_0_0_999px_rgba(255,255,255,0.7)]" />
        </div>
        {cameraError && (
          <p className="absolute inset-0 flex items-center justify-center bg-white/90 p-6 text-center text-sm text-red-600">
            {cameraError}
          </p>
        )}
      </div>
      <p className="mt-3 text-center text-sm text-ink">Position your face inside the oval</p>

      <div className="mt-auto pt-8">
        <Button className="h-[60px]" onClick={takeShot} loading={isPending} disabled={!ready}>
          Take shot
        </Button>
      </div>
    </StepShell>
  );
}