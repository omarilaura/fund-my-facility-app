from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils.text import slugify
from facilities.models import (
    County,
    SubCounty,
    Facility,
    DepartmentTemplate,
    FacilityDepartment,
    ResourceNeed,
)

COUNTIES_47 = [
    ("001", "Mombasa"), ("002", "Kwale"), ("003", "Kilifi"), ("004", "Tana River"),
    ("005", "Lamu"), ("006", "Taita-Taveta"), ("007", "Garissa"), ("008", "Wajir"),
    ("009", "Mandera"), ("010", "Marsabit"), ("011", "Isiolo"), ("012", "Meru"),
    ("013", "Tharaka-Nithi"), ("014", "Embu"), ("015", "Kitui"), ("016", "Machakos"),
    ("017", "Makueni"), ("018", "Nyandarua"), ("019", "Nyeri"), ("020", "Kirinyaga"),
    ("021", "Murang'a"), ("022", "Kiambu"), ("023", "Turkana"), ("024", "West Pokot"),
    ("025", "Samburu"), ("026", "Trans Nzoia"), ("027", "Uasin Gishu"), ("028", "Elgeyo-Marakwet"),
    ("029", "Nandi"), ("030", "Baringo"), ("031", "Laikipia"), ("032", "Nakuru"),
    ("033", "Narok"), ("034", "Kajiado"), ("035", "Kericho"), ("036", "Bomet"),
    ("037", "Kakamega"), ("038", "Vihiga"), ("039", "Bungoma"), ("040", "Busia"),
    ("041", "Siaya"), ("042", "Kisumu"), ("043", "Homa Bay"), ("044", "Migori"),
    ("045", "Kisii"), ("046", "Nyamira"), ("047", "Nairobi"),
]

DEPARTMENTS_14 = [
    ("Maternity (OB/GYN)", "baby"),
    ("Pediatrics", "heart-pulse"),
    ("Emergency (A&E / ER)", "ambulance"),
    ("Outpatient (OPD)", "stethoscope"),
    ("Inpatient", "bed-hospital"),
    ("ICU / NICU", "activity"),
    ("Surgery & Operating Theatre", "scissors"),
    ("Laboratory & Pathology", "flask-conical"),
    ("Pharmacy", "pill"),
    ("Radiology & Imaging", "scan"),
    ("Dental & Oral Health", "smile"),
    ("Mental Health & Psychiatry", "brain"),
    ("Nutrition & Dietetics", "apple"),
    ("Rehabilitation & Physiotherapy", "accessibility"),
]

SAMPLE_SUB_COUNTIES = {
    "Mombasa": ["Likoni", "Mvita", "Changamwe", "Kisauni", "Nyali", "Jomvu"],
    "Nairobi": ["Kibera", "Westlands", "Embakasi East", "Kasarani", "Roysambu", "Starehe"],
    "Kiambu": ["Thika Town", "Ruiru", "Kikuyu", "Kiambu Town", "Limuru", "Gatundu South"],
    "Nakuru": ["Nakuru Town East", "Nakuru Town West", "Naivasha", "Gilgil", "Molo"],
    "Uasin Gishu": ["Ainabkoi", "Kapseret", "Kesses", "Moiben", "Soy", "Turbo"],
}


class Command(BaseCommand):
    help = "Seed Kenya's 47 counties, 14 clinical departments, and sample facilities/needs."

    def handle(self, *args, **options):
        self.stdout.write("Seeding 47 counties...")
        county_map = {}
        for code, name in COUNTIES_47:
            county, _ = County.objects.get_or_create(code=code, defaults={"name": name})
            county_map[name] = county

        self.stdout.write("Seeding sub-counties...")
        sub_map = {}
        for county_name, subs in SAMPLE_SUB_COUNTIES.items():
            county = county_map[county_name]
            for sub_name in subs:
                sub, _ = SubCounty.objects.get_or_create(county=county, name=sub_name)
                sub_map[(county_name, sub_name)] = sub

        self.stdout.write("Seeding 14 clinical departments...")
        dept_templates = []
        for dept_name, icon in DEPARTMENTS_14:
            dept, _ = DepartmentTemplate.objects.get_or_create(
                slug=slugify(dept_name),
                defaults={"name": dept_name, "icon_name": icon},
            )
            dept_templates.append(dept)

        self.stdout.write("Seeding sample facilities and department needs...")
        likoni, created = Facility.objects.get_or_create(
            kmfl_code="KMFL-001-LIKONI-01",
            defaults={
                "name": "Likoni Sub-County Hospital",
                "facility_type": Facility.FacilityType.SUB_COUNTY_HOSPITAL,
                "county": county_map["Mombasa"],
                "sub_county": sub_map[("Mombasa", "Likoni")],
                "description": "Public sub-county hospital serving residents of Likoni and surrounding coastal wards.",
                "readiness_score": 74,
                "is_verified": True,
            },
        )

        if created:
            for dept in dept_templates:
                fd = FacilityDepartment.objects.create(facility=likoni, department=dept)
                if dept.name == "Surgery & Operating Theatre":
                    ResourceNeed.objects.create(
                        facility_department=fd,
                        title="Surgical Theatre Lighting & Anesthesia Support",
                        description="Upgrade operating theatre equipment and emergency surgical supplies.",
                        category=ResourceNeed.SupportCategory.FINANCIAL,
                        target_amount=Decimal("500000.00"),
                        raised_amount=Decimal("340000.00"),
                        status=ResourceNeed.ApprovalStatus.APPROVED,
                    )
                elif dept.name == "Maternity (OB/GYN)":
                    ResourceNeed.objects.create(
                        facility_department=fd,
                        title="Delivery Beds & Newborn Resuscitation Kit",
                        description="2 delivery beds and essential maternal care equipment.",
                        category=ResourceNeed.SupportCategory.EQUIPMENT,
                        target_amount=Decimal("450000.00"),
                        raised_amount=Decimal("315000.00"),
                        quantity_needed=2,
                        status=ResourceNeed.ApprovalStatus.APPROVED,
                    )
                elif dept.name == "Pediatrics":
                    ResourceNeed.objects.create(
                        facility_department=fd,
                        title="Pediatric Phototherapy & Ward Monitors",
                        description="Support neonatal and child inpatient monitoring.",
                        category=ResourceNeed.SupportCategory.FINANCIAL,
                        target_amount=Decimal("300000.00"),
                        raised_amount=Decimal("90000.00"),
                        status=ResourceNeed.ApprovalStatus.APPROVED,
                    )

        self.stdout.write(self.style.SUCCESS("fundmyfacility seed data completed successfully!"))