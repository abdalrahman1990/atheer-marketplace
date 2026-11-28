import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/atheer_models.dart';

class ApiClientException implements Exception {
  final int statusCode;
  final String errorAr;
  final String errorEn;
  ApiClientException(this.statusCode, this.errorAr, this.errorEn);
}

class BootstrapResult {
  final List<CountryRule> countries;
  final List<InfluencerProfile> influencers;
  final List<BookingRecord> bookings;
  final List<ChatMessage> messages;
  final bool isThreadPaid;
  final List<DisputeRecord> disputes;
  final List<LedgerEntryRow> ledger;
  final List<NotificationRecord> notifications;
  final int unreadCount;

  const BootstrapResult({
    required this.countries,
    required this.influencers,
    required this.bookings,
    required this.messages,
    required this.isThreadPaid,
    required this.disputes,
    required this.ledger,
    required this.notifications,
    required this.unreadCount,
  });

  factory BootstrapResult.fromJson(Map<String, dynamic> j) => BootstrapResult(
        countries: ((j['countries'] as List?) ?? const [])
            .map((e) => CountryRule.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        influencers: ((j['influencers'] as List?) ?? const [])
            .map((e) =>
                InfluencerProfile.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        bookings: ((j['bookings'] as List?) ?? const [])
            .map((e) => BookingRecord.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        messages: ((j['messages'] as List?) ?? const [])
            .map((e) => ChatMessage.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        isThreadPaid: j['isThreadPaid'] as bool? ?? false,
        disputes: ((j['disputes'] as List?) ?? const [])
            .map((e) => DisputeRecord.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        ledger: ((j['ledger'] as List?) ?? const [])
            .map((e) => LedgerEntryRow.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        notifications: ((j['notifications'] as List?) ?? const [])
            .map((e) =>
                NotificationRecord.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        unreadCount: (j['unreadCount'] as num?)?.toInt() ?? 0,
      );
}

class LoginApiResult {
  final String token;
  final AuthSessionUser user;
  final BootstrapResult bootstrap;
  const LoginApiResult({
    required this.token,
    required this.user,
    required this.bootstrap,
  });
}

class AtheerApiClient {
  String baseUrl;

  AtheerApiClient({
    this.baseUrl = const String.fromEnvironment(
      'ATHEER_API_URL',
      defaultValue: 'https://ais-pre-47rsgzxfptflamzgtgjece-31451117890.europe-west1.run.app',
    ),
  });

  Uri _uri(String path) {
    final normalized = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return Uri.parse('$normalized$path');
  }

  Future<Map<String, dynamic>> _request(
    String method,
    String path, {
    String? token,
    Map<String, dynamic>? body,
  }) async {
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (token != null && token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }
    late http.Response res;
    final uri = _uri(path);
    const timeout = Duration(seconds: 10);
    if (method == 'GET') {
      res = await http.get(uri, headers: headers).timeout(timeout);
    } else if (method == 'POST') {
      res = await http
          .post(uri, headers: headers, body: jsonEncode(body ?? {}))
          .timeout(timeout);
    } else if (method == 'PATCH') {
      res = await http
          .patch(uri, headers: headers, body: jsonEncode(body ?? {}))
          .timeout(timeout);
    } else {
      throw UnimplementedError(method);
    }

    final decoded = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw ApiClientException(
        res.statusCode,
        decoded['errorAr'] as String? ?? 'تعذر إتمام الطلب.',
        decoded['errorEn'] as String? ?? 'Request failed.',
      );
    }
    return decoded;
  }

  Future<LoginApiResult> login({
    required String mode,
    AtheerRole? role,
    String? email,
    String? password,
    required String locale,
  }) async {
    final json = await _request('POST', '/api/auth/login', body: {
      'mode': mode,
      if (role != null) 'role': role.apiValue,
      if (email != null) 'email': email,
      if (password != null) 'password': password,
      'locale': locale,
    });
    return LoginApiResult(
      token: json['token'] as String,
      user: AuthSessionUser.fromJson(Map<String, dynamic>.from(json['user'] as Map)),
      bootstrap: BootstrapResult.fromJson(
          Map<String, dynamic>.from(json['bootstrap'] as Map)),
    );
  }

  Future<BootstrapResult> createBooking(
    String token, {
    required String influencerId,
    required String serviceId,
    required String slotId,
    required String targetCountryCode,
    required String briefText,
  }) async {
    final json = await _request('POST', '/api/bookings', token: token, body: {
      'influencerId': influencerId,
      'serviceId': serviceId,
      'slotId': slotId,
      'targetCountryCode': targetCountryCode,
      'briefText': briefText,
    });
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> respondBooking(
      String token, String bookingId, String decision) async {
    final json = await _request('POST', '/api/bookings/$bookingId/respond',
        token: token, body: {'decision': decision});
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> payBooking(String token, String bookingId) async {
    final json =
        await _request('POST', '/api/bookings/$bookingId/pay', token: token);
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> submitDeliverable(
      String token, String bookingId, String type, String payload) async {
    final json = await _request('POST', '/api/bookings/$bookingId/deliverable',
        token: token, body: {'type': type, 'payload': payload});
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> reviewDraft(
      String token, String bookingId, String action) async {
    final json = await _request('POST', '/api/bookings/$bookingId/review-draft',
        token: token, body: {'action': action});
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> completeBooking(String token, String bookingId) async {
    final json =
        await _request('POST', '/api/bookings/$bookingId/complete', token: token);
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> sendMessage(
      String token, String rawBody, String locale) async {
    final json = await _request('POST', '/api/messages',
        token: token, body: {'rawBody': rawBody, 'locale': locale});
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> markAllNotificationsRead(String token) async {
    await _request('POST', '/api/notifications/read-all', token: token);
    final boot = await _request('GET', '/api/bootstrap', token: token);
    return BootstrapResult.fromJson(boot);
  }

  Future<BootstrapResult> approveCreator(String token, String id) async {
    final json =
        await _request('POST', '/api/admin/creators/$id/approve', token: token);
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }

  Future<BootstrapResult> executeDisputePayout(
      String token, String disputeId) async {
    final json = await _request(
        'POST', '/api/admin/disputes/$disputeId/execute-payout',
        token: token);
    return BootstrapResult.fromJson(
        Map<String, dynamic>.from(json['bootstrap'] as Map));
  }
}
