import Lottie from "lottie-react";
import loadingAnimation from "@/public/lottie/Loading Dots Blue.json";

export const DotLoading = ({
  className,
  containerClassName,
}: {
  className?: string;
  containerClassName?: string;
}) => {
  return (
    <div
      className={`w-full h-full self-center flex items-center justify-center ${containerClassName}`}
    >
      <Lottie
        animationData={loadingAnimation}
        className={`w-80 h-80 ${className}`}
        loop={true}
        autoplay={true}
      />
    </div>
  );
};
