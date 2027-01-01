# Build from scripts/ only. No client media or credentials in the build context.
FROM ubuntu:24.04@sha256:2198e4c65076e9cb0b3d695219df667c0e3b0072da64ca3c2648aca17dcecaf5
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    ca-certificates git curl unzip python3 pkg-config clang ffmpeg libwayland-dev libxcb1-dev \
    libxkbcommon-dev libfontconfig1-dev libharfbuzz-dev libfreetype-dev libfribidi-dev libicu-dev \
    libglu1-mesa-dev libcairo2-dev libpng-dev libexif-dev zlib1g-dev fonts-dejavu-core libvulkan-dev \
    libshaderc-dev mesa-vulkan-drivers libavcodec-dev libavformat-dev libswscale-dev libswresample-dev libavutil-dev \
    libavfilter-dev util-linux && rm -rf /var/lib/apt/lists/*
WORKDIR /film
RUN git init && git fetch --depth 1 https://github.com/anomalyco/bloodshot.git a08a238ef37841e9a03dfda31c40f7a56df5bb70 \
    && git checkout --detach FETCH_HEAD && git rev-parse HEAD > REVISION && bash scripts/install-toolchain.sh
RUN curl -fsSL https://github.com/gfx-rs/wgpu-native/releases/download/v29.0.1.1/wgpu-linux-x86_64-release.zip -o /tmp/wgpu.zip \
    && unzip -q /tmp/wgpu.zip -d /tmp/wgpu \
    && echo '011dc082d31c060202e519548fdc2163974b3d2042e64be95f5d143ce03dfbd4  /tmp/wgpu/lib/libwgpu_native.a' | sha256sum -c - \
    && cp -R /tmp/wgpu/include/webgpu /usr/local/include/ && cp /tmp/wgpu/lib/libwgpu_native.a /usr/lib/ \
    && rm -rf /tmp/wgpu /tmp/wgpu.zip
COPY expand-embeds.py /tmp/
RUN python3 /tmp/expand-embeds.py && chown -R ubuntu:ubuntu /film
USER ubuntu
CMD ["sleep","infinity"]
