import { useState } from "react";

import "./ClassroomBanner.scss";

const DEFAULT_BANNER = "/images/default-classroom-banner.svg";

export default function ClassroomBanner({
  bannerUrl,
  className = "",
  height = 160,
  children,
}) {
  const [failedUrl, setFailedUrl] = useState(null);

  const imageUrl =
    bannerUrl && bannerUrl !== failedUrl ? bannerUrl : DEFAULT_BANNER;

  return (
    <div className={`classroom-banner ${className}`} style={{ height }}>
      <img
        key={imageUrl}
        src={imageUrl}
        alt=""
        className="classroom-banner-image"
        onError={() => {
          if (imageUrl !== DEFAULT_BANNER) {
            setFailedUrl(imageUrl);
          }
        }}
      />

      {children && <div className="classroom-banner-content">{children}</div>}
    </div>
  );
}
