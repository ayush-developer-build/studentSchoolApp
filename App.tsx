import React, { useRef, useState, useEffect } from 'react';
import {
  StatusBar,
  StyleSheet,
  useColorScheme,
  BackHandler,
  ActivityIndicator,
  View,
  Platform,
  Linking,
  Text,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import NetInfo from '@react-native-community/netinfo';
import { SERVER_URL } from './src/config/constants';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const [hasError, setHasError] = useState(false);

  // Monitor network connectivity status
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected =
        state.isConnected === true || state.isInternetReachable === true;
      setIsConnected(state.isConnected);

      // If we regain connection, reset errors and reload webview
      if (connected) {
        setHasError(false);
        if (webViewRef.current) {
          webViewRef.current.reload();
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Intercept hardware back button on Android
  useEffect(() => {
    const onBackPress = () => {
      if (webViewRef.current && canGoBack) {
        webViewRef.current.goBack();
        return true; // Intercept back press and navigate back in web view history
      }
      return false; // Let default android back press behavior (exit app) handle it
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );
    return () => {
      subscription.remove();
    };
  }, [canGoBack]);

  const handleRetry = () => {
    setHasError(false);
    NetInfo.fetch().then((state) => {
      setIsConnected(state.isConnected);
      if (state.isConnected && webViewRef.current) {
        webViewRef.current.reload();
      }
    });
  };

  // Spoofing Chrome/Safari User Agent to ensure compatibility with modern logins & web features
  const customUserAgent = Platform.select({
    android:
      'Mozilla/5.0 (Linux; Android 10; Android) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    ios:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  });

  const showOfflineScreen = isConnected === false || hasError;

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[
          styles.safeArea,
          {
            backgroundColor: showOfflineScreen
              ? '#222222'
              : isDarkMode
                ? '#121212'
                : '#f8fafc',
          },
        ]}
      >
        <StatusBar
          barStyle={
            showOfflineScreen
              ? 'light-content'
              : isDarkMode
                ? 'light-content'
                : 'dark-content'
          }
          backgroundColor={
            showOfflineScreen
              ? '#222222'
              : isDarkMode
                ? '#121212'
                : '#f8fafc'
          }
        />

        {showOfflineScreen ? (
          <NoInternetScreen onRetry={handleRetry} />
        ) : (
          <WebView
            ref={webViewRef}
            source={{ uri: SERVER_URL }}
            style={styles.webview}
            // Enable JavaScript and storage APIs
            javaScriptEnabled={true}
            domStorageEnabled={true}

            // Enable file access and file URLs
            allowFileAccess={true}
            allowFileAccessFromFileURLs={true}
            allowUniversalAccessFromFileURLs={true}

            // Enable location, cookies and mixed content
            geolocationEnabled={true}
            thirdPartyCookiesEnabled={true}
            sharedCookiesEnabled={true}
            mixedContentMode="always"

            // Media and display configurations
            allowsInlineMediaPlayback={true}
            allowsFullscreenVideo={true}
            mediaPlaybackRequiresUserAction={false}
            javaScriptCanOpenWindowsAutomatically={true}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={true}

            // General browser configuration
            originWhitelist={['*']}
            textZoom={100}
            userAgent={customUserAgent}
            allowsBackForwardNavigationGestures={true}

            // Navigation and lifecycle state management
            onNavigationStateChange={(navState: any) => {
              setCanGoBack(navState.canGoBack);
            }}
            // @ts-ignore
            onPermissionRequest={(request: any) => {
              request.grant(request.resources);
            }}
            onDownloadStart={(event: any) => {
              const { url } = event.nativeEvent;
              Linking.openURL(url).catch((err) => {
                console.warn('Failed to open download link:', err);
              });
            }}
            onLoadStart={() => {
              setHasError(false);
            }}
            onError={() => {
              setHasError(true);
            }}
            onHttpError={() => {
              setHasError(true);
            }}

            // Loading spinner handling
            startInLoadingState={true}
            renderLoading={() => (
              <View
                style={[
                  styles.loadingContainer,
                  { backgroundColor: isDarkMode ? '#121212' : '#ffffff' },
                ]}
              >
                <ActivityIndicator size="large" color="#0055ff" />
              </View>
            )}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const GlobeIcon = ({ color }: { color: string }) => {
  return (
    <View style={styles.globeContainer}>
      {/* Outer circle */}
      <View style={[styles.globeOuter, { borderColor: color }]} />
      {/* Vertical center line */}
      <View style={[styles.globeLineVert, { backgroundColor: color }]} />
      {/* Vertical ellipses (longitude lines) */}
      <View style={[styles.globeEllipseVert, { borderColor: color }]} />
      {/* Horizontal center line */}
      <View style={[styles.globeLineHoriz, { backgroundColor: color }]} />
      {/* Horizontal ellipses (latitude lines) */}
      <View style={[styles.globeEllipseHoriz, { borderColor: color }]} />
      {/* Offline slash/badge at bottom right */}
      <View
        style={[
          styles.offlineBadge,
          { borderColor: 'red', backgroundColor: '#222222' },
        ]}
      >
        <View style={[styles.offlineBadgeSlash, { backgroundColor: 'red' }]} />
      </View>
    </View>
  );
};

const NoInternetScreen = ({ onRetry }: { onRetry: () => void }) => {
  const colors = {
    background: '#222222',
    text: '#ffffff',
    subtext: '#cccccc',
  };

  return (
    <View
      style={[styles.errorContainer, { backgroundColor: colors.background }]}
    >
      <View style={styles.errorContent}>
        {/* Globe Offline Icon */}
        <View style={styles.iconWrapper}>
          <GlobeIcon color={colors.text} />
        </View>

        {/* Main Title */}
        <Text style={[styles.errorTitle, { color: colors.text }]}>
          YOU ARE OFFLINE
        </Text>

        {/* Modern minimal outline retry button */}
        <TouchableOpacity
          style={styles.retryButton}
          onPress={onRetry}
          activeOpacity={0.7}
        >
          <Text style={[styles.retryButtonText, { color: colors.text }]}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 48,
  },
  errorContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 280,
  },
  iconWrapper: {
    marginBottom: 24,
  },
  // Globe drawn with native views (1.5x scale)
  globeContainer: {
    width: 150,
    height: 150,
    position: 'relative',
  },
  globeOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 5,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  globeLineVert: {
    width: 5,
    height: 120,
    position: 'absolute',
    left: 57.5,
    top: 0,
  },
  globeLineHoriz: {
    height: 5,
    width: 120,
    position: 'absolute',
    top: 57.5,
    left: 0,
  },
  globeEllipseVert: {
    width: 66,
    height: 120,
    borderRadius: 33,
    borderWidth: 5,
    position: 'absolute',
    left: 27,
    top: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  globeEllipseHoriz: {
    width: 120,
    height: 66,
    borderRadius: 33,
    borderWidth: 5,
    position: 'absolute',
    top: 27,
    left: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  offlineBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 5,
    position: 'absolute',
    bottom: 30,
    right: 30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  offlineBadgeSlash: {
    width: 5,
    height: 32,
    transform: [{ rotate: '90deg' }],
    borderRadius: 1.5,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 30,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-condensed',
  },
  errorSubtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  bulletsContainer: {
    marginBottom: 40,
  },
  bulletText: {
    fontSize: 16,
    lineHeight: 28,
    marginLeft: 12,
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 8,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default App;
