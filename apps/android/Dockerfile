# Atelier de fabrication de l'appli Android de Rendo (ticket 025) : Trusted Web Activity générée par Bubblewrap.
# Le même atelier sert sur le poste (Docker Desktop) et dans le workflow `release.yml` : rien à installer à part Docker.
# Repris de l'essai 006 (essais/006-android/Dockerfile), versions relevées le 2026-12-14 et revérifiées le 2026-12-19 :
# - Bubblewrap 1.28.1 (npm, publié le 2026-12-01) exige un JDK 17 exactement (refuse 21 et 23 : JdkHelper.validatePath),
#   les build-tools 36.1.0 (BUILD_TOOLS_VERSION) et compile pour Android 36 (modèle de projet : Android Gradle Plugin
#   8.9.1, Gradle 8.11.1, targetSdkVersion 36, minSdkVersion 24) ;
# - JDK : image officielle Eclipse Temurin 17.0.21.1 (Docker Hub), figée par son empreinte ;
# - Node 24.24.0 (empreinte SHA-256 publiée par nodejs.org) ;
# - outils Android en ligne de commande 17093898 (empreinte SHA-1 publiée par dl.google.com/android/repository).
FROM eclipse-temurin:17.0.21.1_2-jdk-noble@sha256:5f91a9572227f2c3a4bc660386ca2c07eb2d280eec1d5f395fa08f4d18c9712e

ARG NODE_VERSION=24.24.0
ARG NODE_SHA256=e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17
ARG CMDLINE_TOOLS_VERSION=17093898
ARG CMDLINE_TOOLS_SHA1=004febf4fc1c08a429c3a8bb9811ce5b48c69652
ARG BUILD_TOOLS_VERSION=36.1.0
ARG PLATFORM_VERSION=android-36
ARG BUBBLEWRAP_VERSION=1.28.1

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl unzip xz-utils \
  && rm -rf /var/lib/apt/lists/*

RUN curl -fsSLo /tmp/node.tar.xz "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
  && echo "${NODE_SHA256}  /tmp/node.tar.xz" | sha256sum -c - \
  && tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 \
  && rm /tmp/node.tar.xz

ENV ANDROID_HOME=/opt/android-sdk
RUN curl -fsSLo /tmp/tools.zip "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS_VERSION}_latest.zip" \
  && echo "${CMDLINE_TOOLS_SHA1}  /tmp/tools.zip" | sha1sum -c - \
  && mkdir -p "${ANDROID_HOME}/cmdline-tools" \
  && unzip -q /tmp/tools.zip -d "${ANDROID_HOME}/cmdline-tools" \
  && mv "${ANDROID_HOME}/cmdline-tools/cmdline-tools" "${ANDROID_HOME}/cmdline-tools/latest" \
  && ln -s "${ANDROID_HOME}/cmdline-tools/latest/bin" "${ANDROID_HOME}/bin" \
  && rm /tmp/tools.zip
# Licences du SDK Android acceptées dans le conteneur seulement.
RUN yes | "${ANDROID_HOME}/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null \
  && "${ANDROID_HOME}/cmdline-tools/latest/bin/sdkmanager" "build-tools;${BUILD_TOOLS_VERSION}" "platforms;${PLATFORM_VERSION}" > /dev/null

RUN npm install -g "@bubblewrap/cli@${BUBBLEWRAP_VERSION}" \
  && mkdir -p /root/.bubblewrap \
  && printf '{"jdkPath":"%s","androidSdkPath":"%s"}\n' "${JAVA_HOME}" "${ANDROID_HOME}" > /root/.bubblewrap/config.json

WORKDIR /travail
