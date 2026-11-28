import '../core/models/atheer_models.dart';

class RoleScreenPermissions {
  static bool canAccessCompany(AtheerRole role) =>
      role == AtheerRole.companyOwner;

  static bool canAccessCreator(AtheerRole role) =>
      role == AtheerRole.influencer;

  static bool canAccessAdmin(AtheerRole role) =>
      role == AtheerRole.adminSuper;
}
