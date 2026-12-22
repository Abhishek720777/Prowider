package com.prowider.config;

import com.prowider.entity.Provider;
import com.prowider.entity.RotationState;
import com.prowider.entity.ServiceEntity;
import com.prowider.repository.ProviderRepository;
import com.prowider.repository.RotationStateRepository;
import com.prowider.repository.ServiceRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {

    private final ServiceRepository serviceRepository;
    private final ProviderRepository providerRepository;
    private final RotationStateRepository rotationStateRepository;

    public DataSeeder(ServiceRepository serviceRepository,
                      ProviderRepository providerRepository,
                      RotationStateRepository rotationStateRepository) {
        this.serviceRepository = serviceRepository;
        this.providerRepository = providerRepository;
        this.rotationStateRepository = rotationStateRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (serviceRepository.count() > 0 && providerRepository.count() > 0) {
            return;
        }

        ServiceEntity s1 = serviceRepository.findByCode("SERVICE_1")
                .orElseGet(() -> serviceRepository.save(new ServiceEntity("SERVICE_1", "Service 1", "Home & Technical Maintenance")));
        ServiceEntity s2 = serviceRepository.findByCode("SERVICE_2")
                .orElseGet(() -> serviceRepository.save(new ServiceEntity("SERVICE_2", "Service 2", "Electrical & Plumbing Solutions")));
        ServiceEntity s3 = serviceRepository.findByCode("SERVICE_3")
                .orElseGet(() -> serviceRepository.save(new ServiceEntity("SERVICE_3", "Service 3", "Full-Stack Renovation & Consulting")));

        if (providerRepository.count() == 0) {
            for (int i = 1; i <= 8; i++) {
                String code = "PROVIDER_" + i;
                String name = "Provider " + i;
                Provider p = new Provider(code, name, 10);
                if (i <= 4) {
                    p.setServices(Set.of(s1, s3));
                } else {
                    p.setServices(Set.of(s2, s3));
                }
                providerRepository.save(p);
            }
        }

        for (String sc : new String[]{"SERVICE_1", "SERVICE_2", "SERVICE_3"}) {
            rotationStateRepository.findByServiceCodeForUpdate(sc)
                    .orElseGet(() -> rotationStateRepository.save(new RotationState(sc, 0)));
        }
    }
}
