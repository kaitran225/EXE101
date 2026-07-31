package com.codetrixstudio.capacitor.GoogleAuth;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.accounts.AccountManagerFuture;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;

import androidx.activity.result.ActivityResult;

import com.codetrixstudio.capacitor.GoogleAuth.capacitorgoogleauth.R;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.OnFailureListener;
import com.google.android.gms.tasks.OnSuccessListener;
import com.google.android.gms.tasks.Task;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin()
public class GoogleAuth extends Plugin {
  private final static String VERIFY_TOKEN_URL = "https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=";
  private final static String FIELD_TOKEN_EXPIRES_IN = "expires_in";
  private final static String FIELD_ACCESS_TOKEN = "accessToken";
  private final static String FIELD_TOKEN_EXPIRES = "expires";
  private final static int SIGN_IN_CANCELLED = 12501;
  public static final int KAssumeStaleTokenSec = 60;

  private GoogleSignInClient googleSignInClient;

  /**
   * Only DEFAULT_SIGN_IN + email + idToken (Web client ID).
   * Do NOT requestScopes("profile"/"email") — those short names are invalid and cause
   * Google's "Something went wrong" after account selection.
   */
  public void loadSignInClient(String webClientId, boolean forceCodeForRefreshToken) {
    GoogleSignInOptions.Builder googleSignInBuilder = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
      .requestIdToken(webClientId)
      .requestEmail()
      .requestProfile();

    if (forceCodeForRefreshToken) {
      googleSignInBuilder.requestServerAuthCode(webClientId, true);
    }

    googleSignInClient = GoogleSignIn.getClient(this.getContext(), googleSignInBuilder.build());
  }

  private String resolveWebClientId() {
    String fromConfig = getConfig().getString("serverClientId",
      getConfig().getString("clientId", null));
    if (fromConfig != null && !fromConfig.isEmpty()) {
      return fromConfig;
    }
    return this.getContext().getString(R.string.server_client_id);
  }

  @Override
  public void load() {
    try {
      boolean forceCode = getConfig().getBoolean("forceCodeForRefreshToken", false);
      loadSignInClient(resolveWebClientId(), forceCode);
    } catch (Exception e) {
      Log.e("GoogleAuth", "Failed to auto-initialize GoogleSignInClient", e);
    }
  }

  @PluginMethod()
  public void signIn(PluginCall call) {
    if (googleSignInClient == null) {
      try {
        loadSignInClient(resolveWebClientId(), false);
      } catch (Exception e) {
        call.reject("Google Sign-In is not initialized", e);
        return;
      }
    }
    // Clear cached account so a bad previous config does not stick
    googleSignInClient.signOut().addOnCompleteListener(task -> {
      Intent signInIntent = googleSignInClient.getSignInIntent();
      startActivityForResult(call, signInIntent, "signInResult");
    });
  }

  @ActivityCallback
  protected void signInResult(PluginCall call, ActivityResult result) {
    if (call == null) return;

    Task<GoogleSignInAccount> completedTask = GoogleSignIn.getSignedInAccountFromIntent(result.getData());

    try {
      GoogleSignInAccount account = completedTask.getResult(ApiException.class);
      String idToken = account.getIdToken();
      if (idToken == null || idToken.isEmpty()) {
        call.reject("Google did not return an idToken. Check Web serverClientId in capacitor.config / strings.xml.");
        return;
      }

      JSObject authentication = new JSObject();
      authentication.put("idToken", idToken);

      try {
        JSONObject accessTokenObject = getAuthToken(account.getAccount(), true);
        authentication.put(FIELD_ACCESS_TOKEN, accessTokenObject.get(FIELD_ACCESS_TOKEN));
        authentication.put(FIELD_TOKEN_EXPIRES, accessTokenObject.get(FIELD_TOKEN_EXPIRES));
        authentication.put(FIELD_TOKEN_EXPIRES_IN, accessTokenObject.get(FIELD_TOKEN_EXPIRES_IN));
      } catch (Exception accessTokenError) {
        Log.w("GoogleAuth", "Access token unavailable; continuing with idToken only", accessTokenError);
      }

      JSObject user = new JSObject();
      user.put("serverAuthCode", account.getServerAuthCode());
      user.put("idToken", idToken);
      user.put("authentication", authentication);
      user.put("name", account.getDisplayName());
      user.put("displayName", account.getDisplayName());
      user.put("email", account.getEmail());
      user.put("familyName", account.getFamilyName());
      user.put("givenName", account.getGivenName());
      user.put("id", account.getId());
      user.put("imageUrl", account.getPhotoUrl());

      call.resolve(user);
    } catch (ApiException e) {
      int code = e.getStatusCode();
      if (SIGN_IN_CANCELLED == code) {
        call.reject("The user canceled the sign-in flow.", "" + code);
      } else if (code == 10) {
        call.reject(
          "DEVELOPER_ERROR (10): package/SHA-1 mismatch. Add Play App signing SHA-1 AND debug SHA-1 to Android OAuth client for com.together.exe",
          "" + code
        );
      } else {
        call.reject("Google Sign-In failed (status " + code + "): " + e.getMessage(), "" + code);
      }
    }
  }

  @PluginMethod()
  public void refresh(final PluginCall call) {
    GoogleSignInAccount account = GoogleSignIn.getLastSignedInAccount(getContext());
    if (account == null) {
      call.reject("User not logged in.");
    } else {
      try {
        JSONObject accessTokenObject = getAuthToken(account.getAccount(), true);
        JSObject authentication = new JSObject();
        authentication.put("idToken", account.getIdToken());
        authentication.put(FIELD_ACCESS_TOKEN, accessTokenObject.get(FIELD_ACCESS_TOKEN));
        authentication.put("refreshToken", "");
        call.resolve(authentication);
      } catch (Exception e) {
        e.printStackTrace();
        call.reject("Something went wrong while retrieving access token", e);
      }
    }
  }

  @PluginMethod()
  public void signOut(final PluginCall call) {
    if (googleSignInClient == null) {
      call.resolve();
      return;
    }
    googleSignInClient.signOut()
      .addOnSuccessListener(getActivity(), (OnSuccessListener<Void>) aVoid -> call.resolve())
      .addOnFailureListener(getActivity(), (OnFailureListener) e -> call.reject("Sign out failed", e));
  }

  @PluginMethod()
  public void initialize(final PluginCall call) {
    String clientId = call.getData().getString("serverClientId",
      call.getData().getString("clientId", resolveWebClientId()));
    boolean forceCodeForRefreshToken = call.getData().getBoolean("grantOfflineAccess",
      getConfig().getBoolean("forceCodeForRefreshToken", false));

    loadSignInClient(clientId, forceCodeForRefreshToken);
    call.resolve();
  }

  private JSONObject getAuthToken(Account account, boolean retry) throws Exception {
    AccountManager manager = AccountManager.get(getContext());
    AccountManagerFuture<Bundle> future = manager.getAuthToken(account, "oauth2:profile email", null, false, null, null);
    Bundle bundle = future.getResult();
    String authToken = bundle.getString(AccountManager.KEY_AUTHTOKEN);
    try {
      return verifyToken(authToken);
    } catch (IOException e) {
      if (retry) {
        manager.invalidateAuthToken("com.google", authToken);
        return getAuthToken(account, false);
      } else {
        throw e;
      }
    }
  }

  private JSONObject verifyToken(String authToken) throws IOException, JSONException {
    URL url = new URL(VERIFY_TOKEN_URL + authToken);
    HttpURLConnection urlConnection = (HttpURLConnection) url.openConnection();
    urlConnection.setInstanceFollowRedirects(true);
    String stringResponse = fromStream(new BufferedInputStream(urlConnection.getInputStream()));
    Log.d("AuthenticatedBackend", "token verification: " + stringResponse);
    JSONObject jsonResponse = new JSONObject(stringResponse);
    int expires_in = jsonResponse.getInt(FIELD_TOKEN_EXPIRES_IN);
    if (expires_in < KAssumeStaleTokenSec) {
      throw new IOException("Auth token soon expiring.");
    }
    jsonResponse.put(FIELD_ACCESS_TOKEN, authToken);
    jsonResponse.put(FIELD_TOKEN_EXPIRES, expires_in + (System.currentTimeMillis() / 1000));
    return jsonResponse;
  }

  private static String fromStream(InputStream is) throws IOException {
    BufferedReader reader = new BufferedReader(new InputStreamReader(is));
    StringBuilder sb = new StringBuilder();
    String line;
    while ((line = reader.readLine()) != null) {
      sb.append(line).append("\n");
    }
    reader.close();
    return sb.toString();
  }
}
